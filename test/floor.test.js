/* An automaton on the ground (src/courses/k25/land): where its pieces are, building it with the hands and walking a word on it. No picture. */
import assert from 'node:assert/strict';
import test from 'node:test';
import { LANTERNS, LIGHT, TOLLS, TURNSTILE } from '../src/courses/k25/coast/play.js';
import { createHands } from '../src/courses/k25/land/hands.js';
import { createPlan } from '../src/courses/k25/land/plan.js';
import { accepts, problems } from '../src/theory/automata.js';
import { layout } from '../src/ui/drawing.js';

const ALL = [TURNSTILE, LIGHT, TOLLS, ...LANTERNS], far = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);
function floor(machine, o = {}) {
  const log = [], on = Object.fromEntries(['ready', 'press', 'back', 'step', 'end', 'wrong', 'take', 'lay', 'drop', 'start', 'final'].map(k => [k, (...a) => log.push([k, ...a])]));
  const plan = createPlan(machine), hands = createHands(machine, { plan, on, ...o });
  let at = { x: 1e3, z: 1e3 };
  /** Straight there, a step of a fast runner at a time. */
  const go = (x, z) => { const n = Math.ceil(Math.hypot(x - at.x, z - at.z) / .4), from = at; if (from.x < 1e3) for (let i = 1; i < n; i++) hands.feel(from.x + (x - from.x) * i / n, from.z + (z - from.z) * i / n); at = { x, z }; hands.feel(x, z); };
  const f = {
    jump(x, z) { at = { x, z }; hands.feel(x, z); },
    log, plan, hands, go, names: () => log.map(e => e[0]), last: name => log.filter(e => e[0] === name).at(-1)?.[1],
    disc(id) { const q = plan.state(id), w = plan.world(q.x, q.y); go(w.x, w.z); },
    plate(from, letter) { const p = plan.rails(hands.moves).find(w => w.from === from && w.letters.includes(letter)).plates[letter], w = plan.world(p.x, p.y); go(w.x, w.z); }
  };
  return f;
}
const word = (f, w) => { f.hands.walk(w); f.disc(f.hands.reading.from); for (const l of w) { const { at } = f.hands.reading, to = f.hands.to(at, l); f.plate(at, l); f.disc(to); } };

test('the page is the world, turned to whoever reads it', () => {
  for (const m of ALL) {
    const p = createPlan(m);
    for (const q of m.states) { const w = p.world(p.state(q.id).x, p.state(q.id).y); assert.ok(Math.hypot(w.x - q.x, w.z - q.y) < 1e-9); }
    /* The start is on the left of what comes next, for whoever comes along the road. At the tolls it is above, beside the bar that is down. */
    assert.ok(m === TOLLS ? p.states[0].y < p.states[1].y - 1 : p.states[0].x < p.states[1].x - 1, m.id);
  }
  const t = createPlan(TURNSTILE);
  for (const q of ['locked', 'open']) assert.equal(Math.round(t.state(q).loop), 0, 'both loops stand above, clear of the > and of each other');
});

test('floor and paper are one drawing', () => {
  for (const m of ALL) {
    const p = createPlan(m), paper = layout(p.drawing);
    for (const q of m.states) assert.deepEqual(p.mark(q.id), paper.state(q.id).mark);
    for (const w of p.rails(m.moves)) {
      const its = paper.route(w.from, w.to).pts, top = pts => Math.max(...pts.map(([x, y]) => far({ x, y }, p.state(w.from))));
      if (!w.loop) { assert.deepEqual(w.pts, its); continue; }
      /* A loop has the same feet and the same height. */
      for (const i of [0, -1]) assert.ok(Math.hypot(w.pts.at(i)[0] - its.at(i)[0], w.pts.at(i)[1] - its.at(i)[1]) < 1e-6);
      assert.ok(Math.abs(top(w.pts) - top(its)) < .1 * p.r, `${m.id} ${top(w.pts)} ${top(its)}`);
    }
  }
});

test('two sockets never answer the same E, and nothing lies on them', () => {
  for (const m of ALL) {
    const p = createPlan(m), all = m.miss.map(k => ({ ...p.socket(...k), of: k[0] }));
    for (const a of all) {
      for (const b of all) if (a !== b) assert.ok(far(a, b) > 1.7 * p.s, `${m.id} ${far(a, b)}`);
      for (const w of p.rails(p.states.flatMap(q => p.states.map(o => [q.id, 'a', o.id])))) for (const [x, y] of w.pts) assert.ok(far(a, { x, y }) > .4 * p.s, `${m.id}: a rail runs over a socket`);
      for (const q of p.states) assert.ok(far(q, a) > p.r, 'a socket is at the rim');
    }
  }
});

test('no plate lies on another one or on a disc', () => {
  for (const m of ALL) {
    const p = createPlan(m), plates = p.rails(m.moves).flatMap(w => Object.values(w.plates));
    plates.forEach((a, i) => plates.forEach((b, j) => { if (i < j) assert.ok(Math.max(Math.abs(a.x - b.x), Math.abs(a.y - b.y)) >= p.size.plate - .01, `${m.id}`); }));
    for (const a of plates) for (const q of p.states) assert.ok(far(a, q) > p.r + .1, m.id);
  }
});

test('two letters on one arrow are one rail with two plates, a before b', () => {
  const p = createPlan(TOLLS), w = p.rails(TOLLS.moves).find(w => w.key === 'alarm>alarm');
  assert.deepEqual(w.letters, ['a', 'b']); assert.equal(p.rails(TOLLS.moves).length, 5);
  assert.ok(w.plates.a.x < w.plates.b.x - .1 || w.plates.a.y < w.plates.b.y - .1);
});

test('walking a word: plate, disc, end', () => {
  const f = floor(TURNSTILE);
  f.hands.walk('ba');
  assert.equal(f.hands.reading.ready, false);
  f.disc('locked');
  assert.deepEqual([f.hands.reading.ready, f.hands.reading.letter, f.hands.reading.at], [true, 'b', 'locked']);
  f.plate('locked', 'b'); assert.deepEqual(f.hands.reading.pressed, { from: 'locked', letter: 'b', to: 'open' });
  f.disc('open'); assert.deepEqual(f.last('step'), { from: 'locked', letter: 'b', to: 'open', i: 1, left: 'a', word: 'ba' });
  assert.equal(f.last('end'), undefined, 'a second ring does not end a word');
  f.plate('open', 'a'); f.disc('locked');
  assert.deepEqual(f.last('end'), { word: 'ba', at: 'locked', yes: false }); assert.equal(f.hands.reading.over, true);
  assert.ok(!f.names().includes('wrong'));
});

test('a loop: out to its plate and back into the same disc', () => {
  const f = floor(TURNSTILE);
  word(f, 'a');
  assert.deepEqual(f.names(), ['ready', 'press', 'step', 'end']); assert.equal(f.last('end').yes, false);
});

test('every short word ends as the theory says, on every machine', () => {
  const words = ['']; for (let i = 0; words[i].length < 4; i++) words.push(words[i] + 'a', words[i] + 'b');
  for (const m of ALL) for (const w of words) {
    const f = floor({ ...m, miss: [] });
    word(f, w);
    const M = { alphabet: m.alphabet, states: m.states.map(q => q.id), start: m.start, finals: m.finals, moves: m.moves };
    assert.deepEqual([f.last('end')?.word, f.last('end')?.yes, f.names().includes('wrong')], [w, accepts(M, w), false], `${m.id} ${w}`);
  }
});

test('wrong plate, wrong disc: said once, and nothing moves', () => {
  const f = floor(TURNSTILE);
  f.hands.walk('ab'); f.disc('locked');
  f.plate('locked', 'b'); f.hands.feel(...Object.values(f.plan.world(f.plan.rails(f.hands.moves).find(w => w.key === 'locked>open').plates.b.x, f.plan.rails(f.hands.moves).find(w => w.key === 'locked>open').plates.b.y)));
  assert.equal(f.names().filter(n => n === 'wrong').length, 1);
  assert.deepEqual([f.last('wrong').kind, f.last('wrong').got, f.last('wrong').want, f.last('wrong').at], ['letter', 'b', 'a', 'locked']);
  f.disc('open');
  assert.deepEqual([f.last('wrong').kind, f.last('wrong').to, f.last('wrong').arrow], ['disc', 'open', { from: 'locked', letter: 'a', to: 'locked' }]);
  assert.equal(f.hands.reading.i, 0);
  f.disc('locked'); f.plate('locked', 'a'); f.disc('locked');
  assert.deepEqual([f.hands.reading.i, f.hands.reading.letter], [1, 'b']);
});

test('whoever steps on the plate and turns back has read nothing', () => {
  const f = floor(TURNSTILE);
  f.hands.walk('b'); f.disc('locked'); f.plate('locked', 'b'); f.disc('locked');
  assert.deepEqual([f.hands.reading.pressed, f.hands.reading.i, f.last('back')?.letter], [null, 0, 'b']);
});

test('straight from disc to disc, between the two lanes, is the arrow that leads there', () => {
  const f = floor(TURNSTILE);
  f.hands.walk('ba'); f.disc('locked'); f.disc('open'); f.disc('locked');
  assert.deepEqual([f.last('end')?.word, f.names().includes('wrong')], ['ba', false]);
});

test('walking freely writes the word, and the end may come more than once', () => {
  const f = floor(TURNSTILE);
  f.hands.walk(null); f.disc('locked');
  f.plate('locked', 'a'); f.disc('locked'); f.plate('locked', 'b'); f.disc('open');
  assert.equal(f.hands.reading.word, 'ab');
  assert.deepEqual(f.hands.end(), { word: 'ab', at: 'open', yes: true }); assert.equal(f.hands.reading.over, true); assert.equal(f.hands.end(), null);
  f.plate('open', 'a'); assert.equal(f.hands.reading.over, false); assert.equal(f.hands.end(), null, 'not in the middle of an arrow');
  f.disc('locked'); assert.deepEqual(f.hands.end(), { word: 'aba', at: 'locked', yes: false });
  f.hands.rest(); assert.equal(f.hands.reading, null);
});

/* ----- taken along an arrow (hands.js, lead): as floor.js does it with the pigeon, but here the test is the one who carries ----- */
function led(machine) {
  const taken = [], f = floor(machine, { lead: (arrow, from) => taken.push({ arrow, from }) });
  /** Off the disc he stands on, where the arrow of this letter begins, or so many degrees beside it. */
  f.off = (id, letter, beside = 0, out = .5) => { const q = f.plan.state(id), to = f.hands.to(id, letter), w = f.plan.way(id, to), deg = (w.loop ? q.loop : w.out) + beside, p = f.plan.world(q.x + Math.sin(deg * Math.PI / 180) * (f.plan.r + out), q.y - Math.cos(deg * Math.PI / 180) * (f.plan.r + out)); f.go(p.x, p.z); };
  f.carry = () => { const t = taken.shift(), l = f.plan.land(t.arrow.from, t.arrow.to), w = f.plan.world(l.x, l.y); if (t.from === 'foot') f.hands.tread(t.arrow); f.hands.arrive(t.arrow); f.jump(w.x, w.z); return t; };
  return Object.assign(f, { taken });
}

test('he steps off the disc where the arrow begins and is taken to its end: press on the plate, step on the disc', () => {
  const f = led(TURNSTILE);
  f.hands.walk('ba'); f.disc('locked'); f.off('locked', 'b');
  assert.deepEqual(f.taken, [{ arrow: { from: 'locked', letter: 'b', to: 'open' }, from: 'foot' }]); assert.deepEqual(f.hands.reading.led, { from: 'locked', letter: 'b', to: 'open' });
  assert.deepEqual(f.names(), ['ready'], 'nothing is read before he is on the plate');
  f.plate('locked', 'a'); f.disc('locked'); assert.deepEqual(f.names(), ['ready'], 'while he is taken his feet read nothing');
  f.hands.tread(f.taken[0].arrow); assert.deepEqual(f.hands.reading.pressed, { from: 'locked', letter: 'b', to: 'open' });
  f.taken.unshift(f.taken[0]); f.taken[0] = { ...f.taken[1], from: 'plate' }; f.taken.splice(1, 1); f.carry();
  assert.deepEqual(f.names(), ['ready', 'press', 'step']); assert.deepEqual([f.hands.reading.at, f.hands.reading.led, f.hands.over], ['open', null, 'open']);
  f.disc('open'); f.off('open', 'a'); f.carry();
  assert.deepEqual(f.last('end'), { word: 'ba', at: 'locked', yes: false }); assert.ok(!f.names().includes('wrong'));
});

test('towards the arrow is enough when it is the one the word wants, and the lane that comes back beside it takes nobody', () => {
  const f = led(TURNSTILE), back = f.plan.way('open', 'locked').in - f.plan.way('locked', 'open').out;
  f.hands.walk('b'); f.disc('locked'); f.off('locked', 'b', back);   /* on the point of the arrow that arrives there */
  assert.equal(f.taken[0]?.arrow.letter, 'b'); f.carry(); assert.equal(f.last('end').yes, true);
});

test('an arrow with another letter does not take him: said once, and again only after he was back on the disc', () => {
  const f = led(TURNSTILE);
  f.hands.walk('b'); f.disc('locked'); f.off('locked', 'a'); f.off('locked', 'a', 4); f.plate('locked', 'a'); f.hands.feel(...Object.values(f.plan.world(f.plan.plate('locked', 'a', 'locked').x, f.plan.plate('locked', 'a', 'locked').y)), 1);
  assert.equal(f.taken.length, 0); assert.equal(f.names().filter(n => n === 'wrong').length, 1);
  assert.deepEqual(f.last('wrong'), { kind: 'letter', got: 'a', arrow: { from: 'locked', letter: 'a', to: 'locked' }, at: 'locked', want: 'b' });
  f.disc('locked'); f.off('locked', 'a'); assert.equal(f.names().filter(n => n === 'wrong').length, 2);
  f.disc('locked'); f.off('locked', 'b'); f.carry(); assert.equal(f.last('end').yes, true);
});

test('he leaves the disc between two arrows: nothing takes him. He comes onto the arrow from the side, shaft or point: it takes him', () => {
  const f = led(TURNSTILE), q = f.plan.state('locked'), down = f.plan.world(q.x, q.y + f.plan.r + .6), w = f.plan.rails(TURNSTILE.moves).find(o => o.key === 'locked>open');
  /** A point so far along the arrow from locked to open, and so many metres beside it, away from the lane that comes back. */
  const [a, b] = [w.pts[0], w.pts.at(-1)], l = Math.hypot(b[0] - a[0], b[1] - a[1]), other = f.plan.way('open', 'locked').pts[0], out = Math.sign((other[0] - a[0]) * (b[1] - a[1]) - (other[1] - a[1]) * (b[0] - a[0])) || 1;
  const spot = (k, beside = 0) => f.plan.world(a[0] + (b[0] - a[0]) * k - (b[1] - a[1]) / l * beside * out, a[1] + (b[1] - a[1]) * k + (b[0] - a[0]) / l * beside * out), jump = (f, p) => f.jump(p.x, p.z);
  f.hands.walk('bb'); f.disc('locked'); f.go(down.x, down.z); assert.equal(f.taken.length, 0, 'out below, where no arrow is');
  jump(f, spot(.3, 1)); assert.equal(f.taken.length, 0, 'beside the arrow');
  jump(f, spot(.1, .2)); assert.deepEqual(f.taken, [{ arrow: { from: 'locked', letter: 'b', to: 'open' }, from: 'foot' }], 'on its shaft, from the side'); f.carry();
  /* The word is at the other disc now, and this arrow does not begin there: it says so if he stays on it, and not if he only crosses it. */
  const p = spot(.4); f.hands.feel(p.x, p.z, .1); assert.equal(f.taken.length, 0); assert.ok(!f.names().includes('wrong'), 'he only crosses it');
  f.hands.feel(p.x, p.z, .7); assert.deepEqual(f.last('wrong'), { kind: 'away', arrow: { from: 'locked', letter: 'b', to: 'open' }, at: 'open', want: 'b' });
  f.hands.feel(p.x, p.z, .7); assert.equal(f.names().filter(n => n === 'wrong').length, 1, 'once');
  const g = led(TURNSTILE); g.hands.walk('b'); g.disc('locked'); g.go(down.x, down.z);
  jump(g, spot(.72, .5)); assert.equal(g.taken.length, 1, 'on the wide point of the arrow, beside its shaft'); g.carry(); assert.equal(g.last('end').yes, true);
  /* Walking as he likes, the arrow has to say which letter it is: one with two letters takes him from its plate only. */
  const t = led({ ...TOLLS, miss: [] }), loop = t.plan.rails(TOLLS.moves).find(o => o.key === 'alarm>alarm'), top = t.plan.world(...loop.pts[4]), plate = t.plan.world(loop.plates.b.x, loop.plates.b.y);
  t.hands.walk(null, { from: 'alarm' }); t.disc('alarm'); t.jump(top.x, top.z); assert.equal(t.taken.length, 0); t.jump(plate.x, plate.z);   /* not along it: there he would come over a first */ assert.deepEqual([t.taken.length, t.taken[0]?.from, t.taken[0]?.arrow.letter], [1, 'plate', 'b']);
});

test('whoever reaches a plate another way is taken from there, and one who never arrives has read nothing', () => {
  const f = led(TURNSTILE), q = f.plan.state('locked'), down = f.plan.world(q.x, q.y + f.plan.r + 1.4);
  f.hands.walk('b'); f.disc('locked'); f.go(down.x, down.z); f.plate('locked', 'b');
  assert.deepEqual([f.taken[0].from, f.names().at(-1)], ['plate', 'press']);
  f.hands.lost(f.taken.shift().arrow); assert.deepEqual([f.names().at(-1), f.hands.reading.pressed, f.hands.reading.led, f.hands.reading.i], ['back', null, null, 0]);
  f.disc('locked'); f.off('locked', 'b'); f.hands.rest(); f.hands.arrive(f.taken[0].arrow); assert.equal(f.hands.reading, null, 'a walk that was called off stays off');
});

test('every short word, taken along every arrow, ends as the theory says', () => {
  const words = ['']; for (let i = 0; words[i].length < 4; i++) words.push(words[i] + 'a', words[i] + 'b');
  for (const m of [TURNSTILE, LIGHT, TOLLS]) for (const w of words) {
    const f = led({ ...m, miss: [] });
    f.hands.walk(w); f.disc(m.start);
    for (const l of w) { const at = f.hands.reading.at; f.disc(at); f.off(at, l); assert.equal(f.taken.length, 1, `${m.id} ${w}: ${l} from ${at}`); assert.equal(f.carry().arrow.letter, l); }
    const M = { alphabet: m.alphabet, states: m.states.map(q => q.id), start: m.start, finals: m.finals, moves: m.moves };
    assert.deepEqual([f.last('end')?.word, f.last('end')?.yes, f.names().includes('wrong')], [w, accepts(M, w), false], `${m.id} ${w}`);
  }
});

test('where he lands is on the disc, clear of its name, and the picture holds the whole machine on every screen', () => {
  for (const m of ALL) {
    const p = createPlan(m);
    for (const w of p.rails(m.moves)) { const l = p.land(w.from, w.to), q = p.state(w.to); assert.ok(far(l, q) < p.r * .75 && l.y >= q.y - p.r * .35, `${m.id} ${w.key}`); }
    { const q0 = createPlan({ ...m, states: m.states.map((q, i) => ({ ...q, name: `q_${i}` })) }); for (const w of q0.rails(m.moves)) assert.ok(q0.land(w.from, w.to).y <= q0.state(w.to).y - q0.r * .3, 'a short name stands in the lower half of its disc, and he lands above it'); }
    /* On every screen: all there is to read lies between the goal above and whoever speaks below, and nothing is cut at the sides. On a wide one the top left
       corner stays free: that keeps the picture so far back that the post and whoever explains are in it. */
    const read = [...p.states.flatMap(q => [[q.x, q.y - p.r], [q.x, q.y + p.r], [q.x - p.r, q.y], [q.x + p.r, q.y], ...(b => [[b.x - b.w / 2, b.y], [b.x + b.w / 2, b.y + b.h / 2]])(p.label(q.id))]), ...p.rails(m.moves).flatMap(w => [...w.pts, ...Object.values(w.plates).map(c => [c.x, c.y])]), ...m.miss.map(k => { const s = p.socket(...k); return [s.ask.x, s.ask.y]; })];
    for (const [aspect, tan, top, low, corner] of [[16 / 9, Math.tan(27.5 * Math.PI / 180), -.81, .61, true], [844 / 390, Math.tan(27.5 * Math.PI / 180), -.81, .61, true], [4 / 3, Math.tan(27.5 * Math.PI / 180), -.81, .61, true], [390 / 844, 1, -.37, .51, false]]) {
      const f = p.fit(aspect, tan), c = f.home, deepest = f.lens.far;
      assert.ok(Math.abs(deepest - f.reach - f.up / Math.sin(f.pitch)) < 1e-9 && far(p.page(f.about.x, f.about.z), { x: c.x, y: c.y + f.up / Math.tan(f.pitch) }) < 1e-9, 'the camera sees the ground at home');
      for (const [x, y] of read) {
        const t = y - c.y, deep = deepest - t * Math.cos(f.pitch), n = t * Math.sin(f.pitch) / deep / tan, side = (x - c.x) / deep / tan / aspect;   /* t: metres nearer than what it looks at. n: where on the screen, −1 its top, 1 its bottom */
        assert.ok(n > top && n < low && Math.abs(side) < .96 && !(corner && side < -.34 && n < -.4), `${m.id} on ${aspect.toFixed(2)}: something is out of the picture or under the writing of the screen, ${side.toFixed(2)} ${n.toFixed(2)}`);
      }
      /* Whoever walks out of it is followed, and the picture is back where it was when he is. */
      const home = { ...f.about }, out = p.world(p.box.x + p.box.w / 2 + 25, p.box.y), back = p.world(p.box.x, p.box.y);
      p.follow(out.x, out.z); assert.ok(Math.hypot(f.about.x - home.x, f.about.z - home.z) > 2, `${m.id}: it does not go with him`);
      { const c = { x: f.home.x + f.shift.x, y: f.home.y + f.shift.y }, q = p.page(out.x, out.z), deep = deepest - (q.y - c.y) * Math.cos(f.pitch); assert.ok(Math.abs(q.x - c.x) / deep < tan * aspect * .9, `${m.id}: he is out of the picture`); }
      p.follow(back.x, back.z); assert.ok(Math.hypot(f.about.x - home.x, f.about.z - home.z) < 1e-6);
      for (const q of p.states) { const w = p.world(q.x, q.y); p.follow(w.x, w.z); assert.ok(Math.hypot(f.about.x - home.x, f.about.z - home.z) < 1e-6, `${m.id}: the picture moves while he is on a disc`); }
    }
  }
});

test('the arrows of a stacker, [from, reads, takes, to, puts], are arrows for the plan too', () => {
  const p = createPlan({ ...TURNSTILE, alphabet: ['0', '1'], moves: [['locked', 'a', '', 'locked', 'a'], ['locked', 'b', 'a', 'open', '']] });
  assert.equal(p.states.length, 2); assert.ok(p.rails([['locked', '0', 'locked'], ['locked', '1', 'open']]).length === 2);
  assert.ok(p.label('locked'), 'its names have their plates');
});

test('a name gives way to an arrow that comes in where it stands, and stays where it is without one', () => {
  for (const m of ALL) { const p = createPlan(m); for (const [id, b] of p.tags(p.rails(m.moves))) assert.deepEqual(b, p.label(id), `${m.id} ${id}: with the right arrows nothing moves`); }
  let moved = 0;
  for (const m of [LIGHT, TOLLS]) for (const [from, letter] of m.miss) for (const q of m.states) {
    const p = createPlan(m), moves = [...m.moves.filter(([a, l]) => !(a === from && l === letter)), [from, letter, q.id]], list = p.rails(moves);
    for (const [id, b] of p.tags(list)) { if (b.x !== p.label(id).x || b.y !== p.label(id).y) moved++; for (const w of list) for (const [x, y] of w.pts) assert.ok(!(Math.abs(x - b.x) < b.w / 2 && Math.abs(y - b.y) < b.h / 2), `${m.id} ${from} ${letter} ${q.id}: ${w.key} runs under the name of ${id}`); }
  }
  assert.ok(moved > 0);
});

test('nothing of the machine lies behind a question that hangs over it, and its lever stays in the picture', () => {
  const T = Math.tan(27.5 * Math.PI / 180), lever = { x: 9.5, z: -42.5 };
  for (const m of ALL) for (const [aspect, tan] of [[16 / 9, T], [844 / 390, T], [390 / 844, 1]]) for (const taken of [{ x0: -1, x1: 1, y1: -.3 }, { x0: .2, x1: .45, y1: -.6 }]) {
    const p = createPlan(m), f = p.fit(aspect, tan, taken), on = (x, y) => { const t = y - f.home.y, deep = f.lens.far - t * Math.cos(f.pitch); return [(x - f.home.x) / deep / tan / aspect, t * Math.sin(f.pitch) / deep / tan]; };
    for (const [x, y] of [...p.states.flatMap(q => [[q.x, q.y - p.r], [q.x + p.r, q.y], [q.x - p.r, q.y]]), ...p.rails(m.moves).flatMap(w => w.pts)]) { const [a, b] = on(x, y); assert.ok(!(a > taken.x0 && a < taken.x1 && b < taken.y1) && b < .8 && Math.abs(a) < .96, `${m.id} ${aspect.toFixed(2)}`); }
  }
  const p = createPlan(TOLLS, { see: [lever] }), f = p.fit(390 / 844, 1), l = p.page(lever.x, lever.z); assert.ok(Math.abs(l.x - f.home.x) / (f.lens.far - (l.y - f.home.y) * Math.cos(f.pitch)) / (390 / 844) < .91);
});

test('on a phone on its side the drawing clears the card above, speech below and both thumbs', () => {
  for (const m of ALL) for (const [W, H] of [[844, 390], [750, 342], [667, 375], [932, 430]]) for (const talking of [false, true]) {
    const at = (x, y) => [x / W * 2 - 1, y / H * 2 - 1], [lx, ly] = at(176, H - 163), [rx, ry] = at(W - 160, H - 235), T = Math.tan(27.5 * Math.PI / 180), thumbs = { top: (talking ? 48 : 110) / H * 2 - 1, low: talking ? 1 - 210 / H : undefined, left: { x: lx, y: ly }, right: { x: rx, y: ry } };
    const p = createPlan(m), f = p.fit(W / H, T, null, thumbs), on = (x, y) => { const t = y - f.home.y, deep = f.lens.far - t * Math.cos(f.pitch); return [(x - f.home.x) / deep / T / (W / H), t * Math.sin(f.pitch) / deep / T]; };
    for (const [x, y] of [...p.states.flatMap(q => [[q.x, q.y - p.r], [q.x + p.r, q.y], [q.x - p.r, q.y], [q.x, q.y + p.r], ...(b => [[b.x - b.w / 2, b.y + b.h / 2], [b.x + b.w / 2, b.y + b.h / 2]])(p.label(q.id))]), ...p.rails(m.moves).flatMap(w => w.pts)]) {
      const [a, b] = on(x, y); assert.ok(b > thumbs.top && b < (thumbs.low ?? 1) && Math.abs(a) < .96, `${m.id} on ${W}x${H}: under the talk or outside, ${a.toFixed(2)} ${b.toFixed(2)}`); assert.ok(!(a < lx && b > ly) && !(a > rx && b > ry), `${m.id} on ${W}x${H}: under a thumb, ${a.toFixed(2)} ${b.toFixed(2)}`);
    }
  }
});

test('whoever has just taken an arrow lays it nowhere until he has gone a little way with it, or a moment has passed', () => {
  const p = createPlan(TOLLS), h = createHands(TOLLS, { plan: p, yours: {} }), s = p.socket('locked', 'a'), w = p.world(s.x, s.y), q = p.state('alarm'), there = p.world(q.x, q.y);
  h.feel(w.x, w.z, .02); assert.equal(h.ready, false); assert.ok(h.take('locked', 'a')); h.feel(w.x, w.z, .02); assert.equal(h.ready, false, 'the second of two quick presses');
  h.feel(w.x, w.z, .2); assert.equal(h.ready, false); h.feel(w.x, w.z, .4); assert.equal(h.ready, true, 'half a second'); h.drop(); assert.equal(h.ready, false);
  h.take('locked', 'a'); h.feel(w.x, w.z, .02); h.feel(there.x, there.z, .1); assert.equal(h.ready, true, 'or a step');
});

test('a long name has a plate of its own, where nothing else lies', () => {
  for (const m of ALL) {
    const p = createPlan(m), inside = (b, x, y, m = 0) => Math.abs(x - b.x) < b.w / 2 + m && Math.abs(y - b.y) < b.h / 2 + m;
    for (const q of p.states) {
      const b = p.label(q.id); assert.ok(b, `${m.id} ${q.id}`);
      assert.ok(Math.abs(Math.abs(b.y - q.y) - p.r - b.h / 2) < .16 && Math.abs(b.x - q.x) < b.w / 2, 'it touches its disc, above or below');
      assert.ok(inside({ x: p.box.x, y: p.box.y, w: p.box.w, h: p.box.h }, b.x - b.w / 2, b.y + b.h / 2, .01) && inside({ x: p.box.x, y: p.box.y, w: p.box.w, h: p.box.h }, b.x + b.w / 2, b.y - b.h / 2, .01), 'and the picture holds it');
      for (const w of p.rails(m.moves)) { for (const [x, y] of w.pts) assert.ok(!inside(b, x, y, p.size.rail / 2), `${m.id}: ${w.key} runs over the name of ${q.id}`); for (const c of Object.values(w.plates)) assert.ok(!inside(b, c.x, c.y, p.size.plate / 2), `${m.id}: a plate of ${w.key} lies on the name of ${q.id}`); }
      for (const k of m.miss) { const s = p.socket(...k); for (const c of [s, s.ask]) assert.ok(!inside(b, c.x, c.y, .3 * p.s), `${m.id}: the socket ${k} lies on the name of ${q.id}`); }
      for (const o of p.states) assert.ok(o === q || far(o, b) > p.r);
    }
  }
  /* One circle of the tolls has all its arrows below it: there it stands above, and neither the lantern nor he stands in front of it. */
  const up = (m, id) => m === TOLLS && id === 'locked';
  for (const m of ALL) for (const q of m.states) assert.equal(createPlan(m).label(q.id).up, up(m, q.id), `${m.id} ${q.id}: below, where no foot covers it`);
  { const p = createPlan(TOLLS), { x, y } = p.state('locked'); for (const q of p.states) assert.equal(p.label(q.id).x, q.x, 'in the middle of its disc, all three'); assert.ok(p.seat('locked').y > y && p.land('open', 'locked').y >= y && Math.abs(p.label('locked').x - x) < .01); }
  assert.equal(createPlan({ ...TURNSTILE, states: TURNSTILE.states.map((q, i) => ({ ...q, name: `q_${i}` })) }).label('locked'), null, 'q_0 stands in its disc');
});

test('the empty word ends where it begins', () => {
  const f = floor({ ...TOLLS, miss: [] });
  f.hands.walk(''); f.disc('locked');
  assert.deepEqual(f.last('end'), { word: '', at: 'locked', yes: true });
});

test('an arrow is taken, laid, lifted and dropped', () => {
  const f = floor(LIGHT), h = f.hands;
  assert.deepEqual(h.missing, [['low', 'a']]);
  assert.equal(h.take('low', 'b'), false, 'what grandma laid stays'); assert.ok(h.take('low', 'a')); assert.deepEqual(h.held, { from: 'low', letter: 'a' });
  assert.equal(h.take('low', 'a'), false); assert.equal(h.lay(null), false);
  f.disc('high'); assert.ok(h.lay()); assert.equal(h.to('low', 'a'), 'high'); assert.deepEqual(problems(h.machine), []); assert.equal(h.held, null);
  h.take('low', 'a'); assert.equal(f.last('take').lifted, true); h.drop(); assert.equal(h.to('low', 'a'), null); assert.deepEqual(h.missing, [['low', 'a']]);
});

test('what the player built is a text, and what is broken is nothing', () => {
  const f = floor(TOLLS, { yours: { start: true, finals: true } }), h = f.hands;
  assert.deepEqual([h.start, h.finals, h.moves, h.missing.length], [null, [], [], 6]);
  for (const [p, l, q] of TOLLS.moves) { h.take(p, l); h.lay(q); }
  h.put('start', 'open'); h.put('start', 'locked'); h.put('final', 'alarm'); h.put('final', 'alarm'); h.put('final', 'locked'); h.put('final', 'open');
  assert.deepEqual([h.start, h.finals], ['locked', ['locked', 'open']]);
  assert.ok(accepts(h.machine, 'bab') && !accepts(h.machine, 'baa'));
  const text = h.text(), g = floor(TOLLS, { yours: { start: true, finals: true } }).hands;
  g.load(text); assert.deepEqual(g.machine, h.machine); assert.equal(g.text(), text);
  g.take('open', 'a'); g.clear(); assert.deepEqual([g.start, g.finals, g.moves, g.held], [null, [], [], null]);
  for (const t of ['', undefined, null, '{"moves":[["open"', '[]', '{"moves":[["nobody","a","open"],["open","a","nowhere"],3],"start":7,"finals":["x"]}']) { g.load(t); assert.deepEqual([g.start, g.finals, g.moves], [null, [], []]); }
  const l = floor(LIGHT).hands; assert.equal(l.put('start', 'low'), false, 'the > of the lighthouse is not his'); l.clear(); assert.equal(l.start, 'off'); assert.equal(l.moves.length, 5);
});
