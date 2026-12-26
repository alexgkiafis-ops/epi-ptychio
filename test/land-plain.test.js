/* The machines of the Κάμπος (docs/places/plain.md, 4), without a picture: the five drawings against the theory and against the eye, circles that are found (land/discs.js), a drawing that is
   copied and read backwards (land/many.js, crowd.js), and a row that counts (land/counter.js). Nobody sees anything here, but it is the real machines that are walked on. */
import assert from 'node:assert/strict';
import test from 'node:test';
import { Matrix4, Object3D } from 'three';
import { createCrowd, spread, trace } from '../src/courses/k25/land/crowd.js';
import { createView } from '../src/courses/k25/land/floor-share.js';
import { COUNTER, ENTRY, IN, MOUNTAIN, NAMES, OUT, SILO, TURNS, exitOf, meaning, placed } from '../src/courses/k25/land/floor-plain.js';
import { createPlan } from '../src/courses/k25/land/plan.js';
import { accepts, complement, differ, reversal, run } from '../src/theory/automata.js';
import { parse, toNFA } from '../src/theory/regex.js';

/* A canvas that takes everything, and a game that shows nothing. */
const canvas = () => { const c = { width: 1, height: 1 }, g = new Proxy({}, { get: (o, k) => k === 'getImageData' ? (x, y, w, h) => ({ data: new Uint8ClampedArray(w * h * 4) }) : k === 'measureText' ? t => ({ width: 30 * t.length }) : k === 'canvas' ? c : () => g, set: () => true }); c.getContext = () => g; return c; };
globalThis.document ??= { createElement: canvas, querySelector: () => null, getElementById: () => null };
const { createDiscs } = await import('../src/courses/k25/land/discs.js'), { createMany } = await import('../src/courses/k25/land/many.js'), { chain, count, createCounter } = await import('../src/courses/k25/land/counter.js');
const writing = () => { const w = { mesh: new Object3D(), show: () => w, tint: () => w, fade: () => w, draw: () => w, set: () => w, remove() {} }; return w; }, game = { writing, sound() {}, view: null };

const all = n => { const out = ['']; for (let i = 0; out.length < 2 ** (n + 1) - 1; i++) out.push(out[i] + 'a', out[i] + 'b'); return out; }, WORDS = all(9), AB = ['a', 'b'];
const same = (m, text) => assert.equal(differ(m, toNFA(parse(text), AB)), null, text), lean = m => ({ alphabet: m.alphabet, states: m.states.map(q => q.id), start: m.start, finals: m.finals, moves: m.moves });
const GROUND = { x0: 7, x1: 21, z0: -12, z1: 0, face: 0 }, SOUTH = { x0: 7, x1: 21, z0: 11, z1: 22, face: Math.PI };
/** A machine that somebody is at: time goes by in small steps, and he stands where he was put. */
function at(m) {
  const who = { x: 1e3, y: 1, z: 1e3, yaw: 0 }, f = { m, who, time: 0, wait(secs = .1) { for (let t = 0; t < secs - 1e-9; t += .05) m.update(.05, f.time += .05, who); }, go(o) { const p = m.where(o); Object.assign(who, { x: p.x, z: p.z }); f.wait(.6); } };
  return f;
}
const logs = names => { const log = []; return [log, Object.fromEntries(names.map(k => [k, (...a) => log.push([k, ...a])]))]; };

/* ---------- The five drawings and the theory ---------- */
test('each of the five drawings decides exactly what the script says of it', () => {
  same(IN, 'b*a*'); same(OUT, 'a*b*'); same(lean(SILO), 'aa*');
  assert.equal(differ(lean(MOUNTAIN), complement(lean(SILO))), null); for (const w of WORDS) assert.notEqual(accepts(lean(SILO), w), accepts(lean(MOUNTAIN), w), w);
  assert.equal(differ(OUT, reversal(IN)), null, 'the way out is the way in, read from the end');
  assert.deepEqual([accepts(IN, 'bba'), accepts(IN, 'abb'), accepts(OUT, 'abb'), accepts(OUT, 'bba')], [true, false, true, false]);
  assert.deepEqual(MOUNTAIN.states, SILO.states); assert.deepEqual(MOUNTAIN.moves, SILO.moves, 'side by side, the same drawing');
  /* What stands on its circles is true of every word that comes there, and only of those. */
  const says = { clear: w => !/a/.test(w), cargo: w => /a/.test(w) && !/ab/.test(w), mess: w => /ab/.test(w) }, load = { engine: w => !w, cargo: w => /^a+$/.test(w), people: w => /b/.test(w) };
  for (const [m, s] of [[IN, says], [lean(SILO), load]]) for (const w of WORDS) { let q = m.start; for (const l of w) q = m.moves.find(k => k[0] === q && k[1] === l)[2]; for (const id in s) assert.equal(s[id](w), id === q, `${w}: ${id}`); }
});

test('the row that counts: right as long as no more sacks come than it has circles for, and then wrong', () => {
  for (const upto of [2, 3, 4]) {
    const wrong = [];
    for (const w of all(10)) {
      let there = 0, walks = true; for (const l of w) { if (l === 'b' && !there) { walks = false; break; } there += l === 'a' ? 1 : -1; }
      const c = count(w, upto);
      assert.equal(c === null, !walks, w); if (!c) continue;
      assert.equal(c.yes, accepts(chain(upto), w), w); assert.equal(c.real, there, w); assert.equal(c.right, c.yes === (there === 0), w);
      let most = 0, n = 0; for (const l of w) most = Math.max(most, n += l === 'a' ? 1 : -1);
      if (most <= upto) assert.ok(c.right && c.shows === c.real, `${w} on ${upto}`); if (!c.right) wrong.push(w);
    }
    assert.equal(wrong[0], 'a'.repeat(upto + 1) + 'b'.repeat(upto), 'the first word that fools it is one sack more than it can count'); assert.ok(wrong.includes('a'.repeat(upto + 1) + 'b'.repeat(upto + 1)));
    assert.deepEqual([count(wrong[0], upto).yes, count(wrong[0], upto).real, count(`${wrong[0]}b`, upto).yes, count(`${wrong[0]}b`, upto).real, count(`${wrong[0]}b`, upto).shows], [true, 1, false, 0, null]);
  }
});

/* ---------- The five drawings and the eye ---------- */
const rect = (b, x, y) => Math.hypot(Math.max(0, Math.abs(x - b.x) - b.w / 2), Math.max(0, Math.abs(y - b.y) - b.h / 2)), dist = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);
/** What an arrow covers: points of it, each with half its width there. */
const cover = (p, w) => { const n = Math.ceil(w.length / .2), out = []; for (let i = 0; i <= n; i++) { let left = w.length * i / n, k = 1; const tip = w.length - left; for (; k < w.pts.length - 1; k++) { const l = Math.hypot(w.pts[k][0] - w.pts[k - 1][0], w.pts[k][1] - w.pts[k - 1][1]); if (left <= l) break; left -= l; } const [a, b] = [w.pts[k - 1], w.pts[k]], l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1; out.push({ x: a[0] + (b[0] - a[0]) * left / l, y: a[1] + (b[1] - a[1]) * left / l, m: tip < w.head ? p.size.head.wide / 2 * Math.max(.1, tip / w.head) : p.size.rail / 2 }); } return out; };
/** Can all of it be read? up: the circles that are there. open: the tiles of the missing arrows. */
function reads(p, up, moves, open, what) {
  p.stands(up);
  const list = p.rails(moves), names = p.tags(list), discs = up.map(id => p.state(id)), inks = list.map(w => cover(p, w));
  for (const id of up) {
    const b = names.get(id); if (!b) continue;
    for (const [i, pts] of inks.entries()) for (const c of pts) assert.ok(rect(b, c.x, c.y) > c.m, `${what}: ${list[i].key} runs over the name of ${id}`);
    for (const w of list) for (const c of Object.values(w.plates)) assert.ok(Math.max(Math.abs(c.x - b.x) - (p.size.plate + b.w) / 2, Math.abs(c.y - b.y) - (p.size.plate + b.h) / 2) > 0, `${what}: a letter of ${w.key} lies on the name of ${id}`);
    for (const q of discs) if (q.id !== id) assert.ok(rect(b, q.x, q.y) > p.r, `${what}: the name of ${id} lies on ${q.id}`);
    for (const o of up) if (o !== id && names.get(o)) assert.ok(Math.abs(b.x - names.get(o).x) > (b.w + names.get(o).w) / 2 || Math.abs(b.y - names.get(o).y) > (b.h + names.get(o).h) / 2, `${what}: ${id} ${o}`);
    assert.ok(rect(b, p.state(id).x, p.state(id).y) < p.r + .3, `${what}: the name of ${id} is not at its circle`);
  }
  for (const [i, w] of list.entries()) {
    for (const q of discs) if (q.id !== w.from && q.id !== w.to) for (const c of inks[i]) assert.ok(dist(c, q) > p.r + c.m, `${what}: ${w.key} runs over ${q.id}`);
    if (!w.loop) assert.ok(w.length > 1.7, `${what}: ${w.key} is too short to be an arrow`);
    for (let j = 0; j < i; j++) { const v = list[j], ends = [v.from, v.to].filter(q => q === w.from || q === w.to); for (const c of inks[i]) if (!ends.some(q => dist(c, p.state(q)) < p.r + .9)) for (const d of inks[j]) assert.ok(dist(c, d) - c.m - d.m > .03, `${what}: ${w.key} and ${v.key}`); }
  }
  /* the > */
  const first = ['fresh', 'clear', 'p0', 'engine', '0'].find(id => up.includes(id)), [[x0, y0], [x1, y1], [x2, y2]] = p.mark(first).pts;
  for (let i = 0; i <= 12; i++) { const k = Math.abs(i - 6) / 6, q = i < 6 ? { x: x1 + (x0 - x1) * k, y: y1 + (y0 - y1) * k } : { x: x1 + (x2 - x1) * k, y: y1 + (y2 - y1) * k }; for (const [j, pts] of inks.entries()) for (const c of pts) assert.ok(dist(c, q) > c.m + .13, `${what}: ${list[j].key} runs over the >`); for (const b of names.values()) assert.ok(rect(b, q.x, q.y) > .1, `${what}: a name lies on the >`); }
  for (const [q, l] of open) { const s = p.socket(q, l); for (const pts of inks) for (const c of pts) assert.ok(dist(c, s) > c.m + p.size.socket / 2, `${what}: an arrow runs over the tile ${q} ${l}`); for (const b of up.map(id => names.get(id)).filter(Boolean)) assert.ok(rect(b, s.x, s.y) > p.size.socket / 2 && rect(b, s.ask.x, s.ask.y) > p.size.ask, `${what}: the tile ${q} ${l} lies under a name`); }
}
const entry = createDiscs(game, placed(ENTRY, GROUND), { y: 1 }), EMPTY = ENTRY.places.slice(1).map(p => p.id), b0 = ['p0', 'b', 'p0'], a0 = c => ['p0', 'a', c], WAYS = [];
for (const c of EMPTY) { entry.plan.stands(['p0', c]); for (const x of EMPTY) if (x !== c && !entry.plan.crossed(x, [a0(c), b0, [c, 'a', c]])) WAYS.push([c, x]); }

test('the way in reads whichever two of the five empty places he picks, at every step, and whatever he lays that is wrong', () => {
  const p = entry.plan; assert.ok(WAYS.length >= 18); for (const c of EMPTY) assert.ok(WAYS.filter(w => w[0] === c).length >= 3, `there is still a choice after ${c}`);
  reads(p, ['p0'], [], [['p0', 'a'], ['p0', 'b']], 'at first'); reads(p, ['p0'], [b0], [['p0', 'a']], 'then'); reads(p, ['p0'], [b0, ['p0', 'a', 'p0']], [], 'a: the same');
  for (const c of EMPTY) {
    const a1 = [c, 'a', c]; reads(p, ['p0', c], [a0(c), b0], [[c, 'a'], [c, 'b']], c); reads(p, ['p0', c], [a0(c), b0, a1], [[c, 'b']], c); reads(p, ['p0', c], [a0(c)], [['p0', 'b'], [c, 'a'], [c, 'b']], `${c}: a before b`);
    reads(p, ['p0', c], [['p0', 'b', c]], [['p0', 'a'], [c, 'a'], [c, 'b']], `b: a new one, ${c}`); reads(p, ['p0', c], [a0(c), b0, [c, 'a', 'p0']], [[c, 'b']], `${c}: a goes back`); reads(p, ['p0', c], [a0(c), b0, a1, [c, 'b', 'p0']], [], `${c}: b goes back`); reads(p, ['p0', c], [a0(c), b0, a1, [c, 'b', c]], [], `${c}: b the same`);
  }
  for (const [c, x] of WAYS) { reads(p, ['p0', c, x], [a0(c), b0, [c, 'a', c], [c, 'b', x], [x, 'a', x], [x, 'b', x]], [], `${c} ${x}`); reads(p, ['p0', c, x], [a0(c), b0, [c, 'a', x]], [], `a: a new one, ${c} ${x}`); }
});

test('the way out reads for each of them too: copied, turned, with the new start and with both its arrows', () => {
  const L = [['clear', 'b', 'clear'], ['cargo', 'a', 'cargo']], M = [['mess', 'a', 'mess'], ['mess', 'b', 'mess']], T = [['cargo', 'a', 'clear']], three = ['clear', 'cargo', 'mess'], now = ['clear', 'cargo', 'fresh'];
  for (const [c, x] of WAYS) {
    const m = exitOf(JSON.stringify({ moves: [a0(c), [c, 'b', x]] })), p = createMany(game, placed(m, SOUTH), { y: 1 }).plan, w = `${c} ${x}`;
    for (const [q, i] of [['clear', 'p0'], ['cargo', c], ['mess', x]]) { const a = p.state(q), b = entry.plan.state(i), o = p.state('clear'), n = entry.plan.state('p0'); assert.ok(Math.hypot(a.x - o.x - b.x + n.x, a.y - o.y - b.y + n.y) < 1e-9, 'circle for circle where he has put them, though one looks the other way'); }
    assert.ok(![c, x, 'p0'].some(i => dist(ENTRY.places.find(q => q.id === i), m.begin) < 1), `${w}: a place that was free`);
    reads(p, three, [['clear', 'a', 'cargo'], ...L, ['cargo', 'b', 'mess'], ...M], [], `${w} copied`); reads(p, three, [...L, ...T, ['cargo', 'b', 'mess'], ...M], [], `${w} one turned`); reads(p, three, [...L, ...T, ['mess', 'b', 'cargo'], ...M], [], `${w} both turned`);
    reads(p, now, [...L, ...T], m.miss, `${w} new start`); reads(p, now, [...L, ...T, ['fresh', 'ε', 'clear'], ['fresh', 'ε2', 'cargo']], [], `${w} whole`);
    const [one, two] = m.miss.map(k => p.socket(...k)); assert.ok(dist(one, two) > .95, `${w}: its two tiles are apart`);
  }
});

test('the other three read as they lie there, and the picture holds each of them on every screen', () => {
  const silo = createPlan(placed(SILO, SOUTH)), mountain = createPlan(placed(MOUNTAIN, { ...SOUTH, x0: -7, x1: 7 }), { also: [silo] }), counters = [2, 3, 4].map(upto => createCounter(game, placed({ ...COUNTER, upto }, SOUTH), { y: 1 }).plan);
  reads(silo, silo.states.map(q => q.id), SILO.moves, [], 'silo');
  for (const [i, p] of counters.entries()) { const m = chain(i + 2); reads(p, m.states, m.moves, [], `counts to ${i + 2}`); }
  const T = Math.tan(27.5 * Math.PI / 180), thumbs = { top: 110 / 390 * 2 - 1, left: { x: 176 / 844 * 2 - 1, y: (390 - 163) / 390 * 2 - 1 }, right: { x: (844 - 160) / 844 * 2 - 1, y: (390 - 235) / 390 * 2 - 1 } };
  const SCREENS = [[16 / 9, T, null, -.81, .61], [4 / 3, T, null, -.81, .61], [844 / 390, T, thumbs, thumbs.top, 1], [390 / 844, 1, null, -.37, .51]];
  const at = (f, tan, aspect, x, y) => { const t = y - f.home.y, deep = f.lens.far - t * Math.cos(f.pitch); return [(x - f.home.x) / deep / tan / aspect, t * Math.sin(f.pitch) / deep / tan]; }, inside = (f, tan, aspect, x, y, top, low) => { const [s, n] = at(f, tan, aspect, x, y); return n > top && n < low && Math.abs(s) < .96; };
  for (const p of [entry.plan, createMany(game, placed(exitOf(null), SOUTH), { y: 1 }).plan, silo, mountain, counters[2]]) for (const [aspect, tan, hands, top, low] of SCREENS) {
    const f = p.fit(aspect, tan, null, hands), slice = f.lens.slice; assert.ok(f.lens.far < 30, 'and it is near enough to be read');
    for (const [x, y, of] of p.marks) {
      if (slice && (Math.abs(x - p.box.x) > slice / 2 || of[0] === 'below')) continue;
      assert.ok(inside(f, tan, aspect, x, y, top, low), `${aspect.toFixed(2)}: ${at(f, tan, aspect, x, y).map(v => v.toFixed(2))} is out of the picture`);
    }
  }
  /* The way out: with the new start it comes nearer to the three circles that are left, and every name and tile is still in the picture. */
  for (const [c, x] of WAYS) {
    const e = createMany(game, placed(exitOf(JSON.stringify({ moves: [a0(c), [c, 'b', x]] })), SOUTH), { y: 1 }).plan, up = ['clear', 'cargo', 'fresh'], back = [['clear', 'b', 'clear'], ['cargo', 'a', 'cargo'], ['cargo', 'a', 'clear']], whole = [...back, ['fresh', 'ε', 'clear'], ['fresh', 'ε2', 'cargo']];
    for (const [aspect, tan, hands, top, low] of SCREENS) {
      e.focus(null); const all = e.fit(aspect, tan, null, hands).lens.far; e.stands(up); e.focus(up, () => [whole, back]); const f = e.fit(aspect, tan, null, hands); assert.ok(f.lens.far < all * 1.03, `${c} ${x} on ${aspect.toFixed(2)}: ${f.lens.far} ${all}`);
      for (const moves of [back, [...back, ['fresh', 'ε', 'clear']], [...back, ['fresh', 'ε2', 'cargo']], whole]) for (const b of e.tags(e.rails(moves)).values()) for (const i of [-1, 1]) for (const j of [-1, 1]) assert.ok(inside(f, tan, aspect, b.x + i * b.w / 2, b.y + j * b.h / 2, top, low), `${c} ${x} on ${aspect.toFixed(2)}: a name is cut off`);
    }
  }
  /* The row on a screen that is held upright: a window that goes along with him, and never past its ends. The word that is read stands under it, and what the chalk has written belongs
     into the picture as soon as it is there. */
  const p = counters[2], low = q => (t => t * Math.sin(p.frame.pitch) / (p.frame.lens.far - t * Math.cos(p.frame.pitch)))(q - p.frame.home.y), foot = p.state('0').y + p.r + 1; p.fit(390 / 844, 1, null, null, .04); assert.ok(low(foot) < .04 && p.frame.lens.far < 18); p.lower(true); p.fit(390 / 844, 1, null, null, .3); assert.ok(low(p.state('0').y + 3.9) < .3); p.lower(false);
  const f = p.fit(390 / 844, 1), first = p.state('0'), last = p.state('4'); assert.ok(f.lens.slice);
  for (const q of [first, last]) { const w = p.world(q.x, q.y); p.follow(w.x, w.z); const half = (f.lens.far - (q.y - f.home.y) * Math.cos(f.pitch)) * f.lens.side; assert.ok(Math.abs(q.x - f.home.x - f.shift.x) < half * .75, `he is in it on ${q.id}`); assert.ok(Math.abs(f.shift.x) + f.lens.slice / 2 < p.box.w / 2 + .01); }
});

test('two drawings that are read together are in one picture with the boards that tell them apart, and held upright a phone comes nearer to the one he works on', () => {
  const silo = createPlan(placed(SILO, SOUTH)), one = createPlan(placed(MOUNTAIN, { ...SOUTH, x0: -5, x1: 5.4 }), { also: [silo] }), T = Math.tan(27.5 * Math.PI / 180), flat = { top: 110 / 390 * 2 - 1, left: { x: -.58, y: .16 }, right: { x: .62, y: -.2 } };
  const at = (f, x, y, up = 0) => { const { tan, aspect, far } = f.lens, t = y - f.home.y, deep = far - t * Math.cos(f.pitch) - up * Math.sin(f.pitch); return [(x - f.home.x) / deep / tan / aspect, (t * Math.sin(f.pitch) - up * Math.cos(f.pitch)) / deep / tan]; };
  for (const [what, aspect, tan, thumbs, top] of [['held upright', 390 / 844, 1, null, -.7], ['on its side', 844 / 390, T, flat, flat.top], ['wide', 16 / 9, T, null, -1]]) {
    const f = one.fit(aspect, tan, null, thumbs); for (const p of [one, silo]) { for (const [x, y] of p.marks) assert.ok(Math.abs(at(f, x, y)[0]) < .96, what); for (const o of p.posts) { const [x, y] = at(f, o.x, o.y, o.up); assert.ok(Math.abs(x) < .96 && y > top, `${what}: its board is hidden, ${x.toFixed(2)} ${y.toFixed(2)}`); } }
    assert.ok(2 * one.r / (2 * f.lens.far * f.lens.side) * 390 * Math.max(1, aspect) > 45, `${what}: a circle is large enough for a finger`);
  }
  const both = one.fit(390 / 844, 1).lens.far; one.alone(true); assert.ok(one.fit(390 / 844, 1).lens.far < both * .65); for (const [x, y] of one.marks) assert.ok(Math.abs(at(one.frame, x, y)[0]) < .96); const wide = one.fit(16 / 9, T).lens.far; one.alone(false); assert.equal(one.fit(16 / 9, T).lens.far, wide, 'a wide screen has room for both');
});

test('the picture changes when the machine wants it to, together with the camera, and never when the camera is somebody else’s', () => {
  const size = { w: globalThis.innerWidth, h: globalThis.innerHeight }; Object.assign(globalThis, { innerWidth: 1280, innerHeight: 720 });
  const plan = createPlan(placed(SILO, SOUTH), { y: 1 }), sent = [], lens = { aspect: 16 / 9, fov: 55, matrixWorld: new Matrix4() }, camera = { frame: null }, view = createView({ view: { camera: lens }, camera, frame: f => sent.push(f.reach) }, plan), who = { x: 14, z: 16 }, wait = () => { for (let i = 0; i < 40; i++) view.watch(.05, who, 0); };
  const all = view.frame.reach; wait(); camera.frame = { about: plan.frame.about }; wait(); assert.equal(sent.length, 0, 'nothing has changed');
  view.wants(() => plan.focus(['engine', 'cargo'])); assert.equal(view.frame.reach, all, 'a place may ask for it as often as it likes'); wait(); assert.equal(sent.length, 1); assert.ok(sent[0] < all && plan.frame.reach === sent[0]); wait(); assert.equal(sent.length, 1);
  camera.frame = null; view.wants(() => plan.focus(null)); wait(); assert.equal(sent.length, 1, 'he sits in the train, and nobody takes the picture away from him'); assert.equal(view.frame.reach, all, 'whoever asks for it then gets the new one');
  camera.frame = { about: plan.frame.about }; Object.assign(lens, { aspect: 390 / 844, fov: 90 }); wait(); assert.equal(sent.length, 2, 'a phone was turned'); Object.assign(globalThis, { innerWidth: size.w, innerHeight: size.h });
});

/* ---------- Circles that are found ---------- */
function found() {
  const [log, on] = logs(['take', 'lay', 'drop', 'final']), d = createDiscs(game, placed(ENTRY, GROUND), { y: 1, words: (id, { from, letter }) => `${from} ${letter}`, on }), f = at(d);
  return Object.assign(f, { d, log, last: k => log.filter(e => e[0] === k).at(-1)?.[1], lays(from, letter, to) { d.take(from, letter); f.go({ state: to }); return d.lay(); } });
}
test('an arrow on an empty place brings a circle up: one event, with its name, and it can sink again', () => {
  const f = found(), { d } = f;
  assert.deepEqual([d.laid, d.missing, d.down], [['p0'], [['p0', 'a'], ['p0', 'b']], EMPTY]); assert.equal(d.words('p0'), NAMES.clear);
  assert.equal(d.take('p3', 'a'), false, 'an empty place has no arrows');
  assert.ok(f.lays('p0', 'b', 'p3')); assert.deepEqual(f.log.map(e => e[0]), ['take', 'lay']); assert.deepEqual(f.last('lay'), { from: 'p0', letter: 'b', to: 'p3', fresh: true });
  assert.deepEqual([d.laid, d.words('p3'), d.find('p0 b'), d.missing.length], [['p0', 'p3'], 'p0 b', 'p3', 3]);
  assert.deepEqual(d.sink('p3'), [['p0', 'b']]); assert.deepEqual([d.laid, d.missing.length, d.machine.moves, d.sink('p3')], [['p0'], 2, [], null], 'and the arrow is back in its socket');
  assert.ok(d.take('p0', 'b')); f.go({ state: 'p0' }); assert.ok(d.lay()); assert.deepEqual(f.last('lay'), { from: 'p0', letter: 'b', to: 'p0' }, 'the same circle is nothing new');
});
test('all of it, whichever places he picks: the machine of the script, from its text again, and an arrow closes the place it runs across', () => {
  for (const [c, x] of WAYS) {
    const f = found(), { d } = f;
    f.lays('p0', 'b', 'p0'); f.lays('p0', 'a', c); f.lays(c, 'a', c); f.lays(c, 'b', x); d.write(x, 'a', x).write(x, 'b', x); for (const q of ['p0', c]) d.put('final', q);
    same(d.machine, 'b*a*'); assert.equal(d.missing.length, 0); assert.deepEqual(meaning(d.text()), { clear: 'p0', cargo: c, mess: x });
    const g = found().d; g.load(d.text()); assert.deepEqual(g.machine, d.machine); assert.equal(g.text(), d.text()); assert.equal(g.words(x), `${c} b`);
    g.load('{"up":["p1"'); assert.deepEqual([g.laid, g.machine.moves], [['p0'], []], 'a text that was cut off is no text'); d.clear(); assert.deepEqual([d.laid, d.finals], [['p0'], []]);
  }
  const f = found(); f.lays('p0', 'a', 'p2'); assert.deepEqual(f.d.down, ['p3', 'p4', 'p5'], 'one that is closed is not offered to anybody'); f.d.take('p2', 'b'); f.go({ state: 'p1' }); assert.equal(f.d.over, null, 'the arrow lies there'); assert.equal(f.d.lay('p1'), false); f.d.drop(); f.d.take('p0', 'a'); f.go({ state: 'p1' }); assert.ok(f.d.lay(), 'and without it the place is open again');
});
test('what E and a finger do there', () => {
  const f = found(), { d } = f, spot = (id, on = true) => { const s = d.spots.find(o => o.id === id); assert.equal(!!s.when(), on, id); return s; }, ground = d.spots.find(s => s.ground).ground, call = v => typeof v === 'function' ? v() : v;
  d.may({ arrows: true, centre: null }); f.go({ state: 'p4' }); assert.equal(ground.pointed(f.who.x, f.who.z), null, 'an empty place means nothing without an arrow'); spot('signalIn-p4', false);
  d.take('p0', 'a'); f.wait(.7); const s = spot('signalIn-p4'); assert.equal(call(s.verb), 'Βάλε το σε καινούργιο κύκλο'); assert.equal(ground.pointed(f.who.x, f.who.z).spots[0], s); s.do(); assert.equal(f.last('lay').fresh, true);
  d.take('p4', 'a'); f.wait(.7); assert.equal(call(spot('signalIn-p4').verb), 'Βάλε το στον ίδιο κύκλο'); f.go({ state: 'p0' }); assert.equal(call(spot('signalIn-p0').verb), 'Βάλε το σε αυτόν τον κύκλο'); d.drop();
  d.may({ arrows: false, centre: 'final' }); assert.equal(call(spot('signalIn-p0-final').verb), 'Κάνε τον διπλό'); spot('signalIn-p0-final').do(); assert.deepEqual(d.finals, ['p0']); assert.equal(call(spot('signalIn-p0-final').verb), 'Κάνε τον μονό');
});
test('a circle that has just come up shows its missing arrows only when he may take one again', () => {
  /* What one sees one can step on: so the steps tell which tiles are there. */
  const tile = (d, q, l) => { const s = d.plan.socket(q, l), w = d.plan.world(s.x, s.y); return d.solids.some(o => o.tag === 'plate' && o.y1 > 1.12 && Math.hypot((o.x0 + o.x1) / 2 - w.x, (o.z0 + o.z1) / 2 - w.z) < .05); };
  const f = found(), { d } = f; f.wait(); assert.ok(tile(d, 'p0', 'a')); d.may({ arrows: true }); f.lays('p0', 'a', 'p3'); d.may({ arrows: false }); f.wait(); assert.deepEqual([tile(d, 'p3', 'b'), tile(d, 'p0', 'b')], [false, true]);
  d.may({ arrows: true }); f.wait(); assert.ok(tile(d, 'p3', 'b')); const g = found(); g.d.may(null).load(d.text()); g.wait(); assert.ok(tile(g.d, 'p3', 'b'), 'what was there before is there at once');
});
test('the lantern goes along with the train: bba ends on a double circle, abb in the trap', async () => {
  const f = found(), { d } = f; d.load(JSON.stringify({ up: ['p1', 'p2'], moves: [a0('p1'), b0, ['p1', 'a', 'p1'], ['p1', 'b', 'p2'], ['p2', 'a', 'p2'], ['p2', 'b', 'p2']], finals: ['p0', 'p1'], names: {} }));
  for (const [w, path, yes] of [['bba', ['p0', 'p0', 'p0', 'p1'], true], ['abb', ['p0', 'p1', 'p2', 'p2'], false]]) { let r = null; d.run(w).then(o => { r = o; }); for (let i = 0; i < 400 && !r; i++) { f.wait(.05); await null; } assert.deepEqual([r.path, r.yes], [path, yes], w); }
  let passed = false; d.passes('b').then(() => { passed = true; }); f.wait(.3); await null; assert.equal(passed, false); f.wait(4); await null; assert.ok(passed, 'the wagon has rolled past');
});

/* ---------- The same drawing backwards ---------- */
function copied() {
  const [log, on] = logs(['turn', 'away', 'take', 'lay', 'drop', 'start', 'final', 'drawn']), m = createMany(game, placed(exitOf(null), SOUTH), { y: 1, yours: { finals: true }, on });
  return Object.assign(at(m), { log, last: k => log.filter(e => e[0] === k).at(-1)?.[1] });
}
const settles = async (f, p) => { let done = false, out; p.then(o => { done = true; out = o; }); for (let i = 0; i < 800 && !done; i++) { f.wait(.05); await null; await null; } assert.ok(done); return out; };
test('it is copied circle by circle and arrow by arrow, and is the first drawing then', async () => {
  const f = copied(), { m } = f; assert.equal(differ(m.machine, IN), null); m.blank(); f.wait(.2);
  await settles(f, m.draw(4)); const drawn = f.log.filter(e => e[0] === 'drawn').map(e => Object.keys(e[1])[0]);
  assert.deepEqual(drawn, [...Array(3).fill('state'), ...Array(5).fill('arrow'), 'start', 'final', 'final']); assert.equal(differ(m.machine, IN), null);
});
test('two arrows turned, one circle gone, a new start with two arrows, one double circle left: exactly the words read from the end', () => {
  const f = copied(), { m } = f, go = q => { f.go({ state: q }); return m.lay(); };
  for (const t of TURNS) assert.ok(m.turn(...t)); assert.deepEqual(f.last('turn'), { from: 'mess', letter: 'b', to: 'cargo', was: { from: 'cargo', to: 'mess' } }); assert.equal(m.turn('cargo', 'a', 'cargo'), false, 'a loop stays the same loop');
  m.away(['mess']); assert.deepEqual(m.machine.states, ['clear', 'cargo']); assert.deepEqual(m.missing, []); assert.equal(m.take('fresh', 'ε'), false, 'it is not there yet');
  assert.ok(m.begin()); assert.equal(m.begin(), false); assert.deepEqual([m.start, m.missing], ['fresh', [['fresh', 'ε'], ['fresh', 'ε2']]]);
  m.take('fresh', 'ε'); assert.deepEqual(m.held, { from: 'fresh', letter: 'ε' }); go('clear'); assert.deepEqual(f.last('lay'), { from: 'fresh', letter: 'ε', to: 'clear' });
  m.take('fresh', 'ε2'); assert.deepEqual(m.held, { from: 'fresh', letter: 'ε' }, 'both are written ε'); go('clear'); assert.equal(f.last('lay').twice, true, 'and it is told when both lead to the same circle');
  m.take('fresh', 'ε2'); go('cargo'); assert.equal(f.last('lay').twice, undefined); assert.equal(m.missing.length, 0); assert.deepEqual(m.machine.finals, ['clear', 'cargo'], 'still the old ones: here the words happen to be the same with them, the way of the slides wants only the old start');
  m.put('final', 'cargo'); assert.deepEqual(m.machine.finals, ['clear']); assert.equal(differ(m.machine, OUT), null); same(m.machine, 'a*b*');
  const text = m.text(), g = copied().m; g.load(text); assert.equal(differ(g.machine, OUT), null); assert.equal(g.text(), text); g.load('{"turned":[["cl'); assert.equal(differ(g.machine, IN), null); g.clear(); assert.equal(g.start, 'clear');
});
test('he takes the trap out and puts the new circle there himself, with E or with a finger, and each only when it has its turn', () => {
  const f = copied(), { m } = f, spot = k => m.spots.find(o => o.id === `signalOut-${k}`), offers = k => { f.wait(.1); return !!spot(k).when(); }, points = () => m.spots.find(s => s.ground).ground.pointed(f.who.x, f.who.z)?.spots ?? null, call = v => typeof v === 'function' ? v() : v;
  for (const t of TURNS) m.turn(...t); m.may({ turn: false, arrows: false, centre: null }); f.go({ state: 'mess' }); assert.equal(offers('mess-away'), false); f.go({ state: 'fresh' }); assert.equal(offers('fresh-begin'), false); assert.equal(points(), null, 'an empty place means nothing before its turn');
  m.may({ away: ['mess'] }); f.go({ state: 'cargo' }); assert.equal(offers('cargo-away'), false, 'only what nothing leads to'); f.go({ state: 'mess' }); assert.ok(offers('mess-away') && points().includes(spot('mess-away'))); assert.deepEqual([call(spot('mess-away').verb), call(spot('mess-away').title)], ['Βγάλε τον κύκλο', NAMES.mess]);
  spot('mess-away').do(); assert.equal(f.last('away'), 'mess'); assert.deepEqual([m.gone, m.start, m.machine.states], [['mess'], 'clear', ['clear', 'cargo']]); assert.equal(offers('mess-away'), false);
  const g = copied().m; g.load(m.text()); assert.deepEqual([g.gone, g.start, g.turned.length], [['mess'], 'clear', 2], 'whoever comes back finds it as far as he has got');
  m.may({ away: null, begin: true }); f.go({ state: 'fresh' }); assert.ok(offers('fresh-begin') && points().includes(spot('fresh-begin'))); assert.equal(call(spot('fresh-begin').verb), 'Βάλε καινούργιο κύκλο');
  spot('fresh-begin').do(); assert.equal(f.last('start'), 'fresh'); assert.deepEqual([m.start, m.gone, m.missing.length], ['fresh', ['mess'], 2]); assert.equal(offers('fresh-begin'), false, 'once');
});
test('abb: two lanterns from the new start, one goes out at the first letter while the other becomes two, one ends on the double circle', async () => {
  const f = copied(), { m } = f, seen = []; m.load(JSON.stringify({ turned: TURNS, away: ['mess'], begun: true, laid: ['clear', 'cargo'], finals: ['clear'] })); assert.equal(differ(m.machine, OUT), null);
  const r = await settles(f, m.run('abb', { split: e => { seen.push(['split', ...e.lights]); }, out: e => { seen.push(['out', e.letter, ...e.ids, ...m.lights]); }, each: (l, i, e) => { seen.push([l, ...[...e.lights].sort()]); } }));
  assert.deepEqual(seen, [['split', 'clear', 'cargo'], ['out', 'a', 'clear', 'cargo'], ['a', 'cargo', 'clear'], ['out', 'b', 'cargo', 'clear'], ['b', 'clear'], ['b', 'clear']], 'and whoever goes out is gone before the others roll');
  assert.deepEqual([r.yes, r.by, r.way], [true, ['clear'], ['fresh', 'cargo', 'clear', 'clear', 'clear']]);
  for (const w of all(4)) assert.equal((await settles(f, m.run(w, { fast: () => true }))).yes, accepts(OUT, w), w);
  const cut = m.run('abb'); f.wait(1); m.lamps(null); await settles(f, cut); assert.deepEqual(m.lights, [], 'whoever ends it in the middle does not get the lanterns back');
});

/* ---------- Any other machine with several lanterns ---------- */
const FOUR = {
  id: 'four', face: Math.PI, alphabet: AB, start: 'q0', finals: ['q2'], states: [{ id: 'q0', x: 0, y: 0 }, { id: 'q1', x: 8, y: 0 }, { id: 'q2', x: 8, y: 8 }, { id: 'trap', x: 0, y: 8 }, { id: 'new', x: 16, y: 8 }],
  moves: [['q0', 'b', 'q1'], ['q1', 'b', 'q2'], ['q2', 'a', 'q2'], ['q2', 'b', 'q2'], ['q0', 'a', 'trap'], ['q1', 'a', 'trap'], ['trap', 'a', 'trap'], ['trap', 'b', 'trap']], begin: { id: 'new' }, miss: [['new', 'ε']]
};
const PLAIN = { alphabet: AB, states: ['q0', 'q1', 'q2', 'trap'], start: 'q0', finals: ['q2'], moves: FOUR.moves }, crowd = () => createCrowd(FOUR, { plan: {}, yours: { finals: true } });
const turned = () => { const c = crowd(); c.turn('q0', 'b', 'q1'); c.turn('q1', 'b', 'q2'); c.away(['trap']); c.begin(); c.take('new', 'ε'); c.lay('q2'); c.put('final', 'q2'); c.put('final', 'q0'); return c; };
test('any machine turned round takes the words from the end to the beginning', () => {
  const c = turned(); assert.equal(differ(c.machine, reversal(PLAIN)), null); assert.deepEqual([c.machine.states, c.start, c.finals], [['q0', 'q1', 'q2', 'new'], 'new', ['q0']]);
  const text = c.text(), other = crowd(); other.load(text); assert.equal(differ(other.machine, c.machine), null); assert.equal(other.text(), text); other.load('{"turned":[["x"'); assert.equal(differ(other.machine, PLAIN), null, 'a text that is broken is no text');
  other.turn('q0', 'b', 'q1'); other.turn('q1', 'b', 'q0'); assert.deepEqual(other.turned, [], 'twice round is as it was'); assert.equal(other.put('start', 'q1'), false, 'the > moves only when the new circle comes up');
});
test('the lanterns are where the theory says, for every word', () => {
  const c = turned(), M = c.machine; for (const w of all(6)) assert.equal(!!trace(M, w), accepts(M, w), w);
  const U = { alphabet: AB, states: ['s', 'p', 'q'], start: 's', finals: ['p'], moves: [['s', 'ε', 'p'], ['s', 'ε2', 'q'], ['p', 'a', 'p'], ['q', 'b', 'q']] }, T = { ...U, moves: U.moves.map(([a, l, b]) => [a, l.startsWith('ε') ? '' : l, b]) };
  for (const w of all(4)) assert.equal(!!trace(U, w), accepts(T, w), w); assert.equal(run(T, '')[0].at.length, 3);
  assert.deepEqual(spread(U.moves, 's'), ['p', 'q'], 'from a start without letters all of them go on, and none stays'); assert.deepEqual(spread(FOUR.moves, 'q0'), ['q0']);
});

/* ---------- The row that counts, walked ---------- */
function counting(upto = 2) {
  const [log, on] = logs(['ready', 'step', 'end', 'refused']), c = createCounter(game, placed({ ...COUNTER, upto }, SOUTH), { y: 1, on }), f = at(c);
  return Object.assign(f, { c, log, last: k => log.filter(e => e[0] === k).at(-1)?.[1], count: k => log.filter(e => e[0] === k).length, walks(word) { if (!c.reading?.ready || c.reading.over) { c.walk(); f.go({ state: '0' }); } for (const l of word) { const from = c.reading.at, to = c.machine.moves.find(m => m[0] === from && m[1] === l)[2]; f.go({ plate: [from, l] }); f.go({ state: to }); } } });
}
test('walked, it tells what it believes and what is there, and ends with both', () => {
  const f = counting(), { c } = f; f.walks('aaabb'); assert.deepEqual(f.last('step'), { letter: 'b', shows: 0, real: 1, word: 'aaabb', from: '1', to: '0' }); c.end(); assert.deepEqual(f.last('end'), { word: 'aaabb', yes: true, shows: 0, real: 1, right: false });
  assert.deepEqual([c.twice, c.counts], ['2', [2, 3]], 'with two and with three he was on the same circle');
  f.walks('ab'); c.end(); assert.deepEqual(f.last('end'), { word: 'ab', yes: true, shows: 0, real: 0, right: true }); assert.equal(c.twice, null);
  f.walks('aaabbb'); c.end(); assert.deepEqual(f.last('end'), { word: 'aaabbb', yes: false, shows: null, real: 0, right: false });
  for (const w of all(5)) if (count(w, 2)) { f.walks(w); c.end(); const { shows, real, yes, right } = count(w, 2); assert.deepEqual(f.last('end'), { word: w, yes, shows, real, right }); }
});
test('the chalk shows the first circle that meant two numbers, of the word he walked or of any other', () => {
  const f = counting(), { c } = f; for (const [w, circle, counts] of [['aaabb', '2', [2, 3]], ['aab', null, null], ['aaaaabbb', '2', [2, 3]], ['aabaa', '2', [2, 3]]]) { c.marks(true, w); assert.deepEqual([c.twice, c.counts], [circle, counts], w); }
  assert.equal(c.word, '', 'nobody has walked it'); c.marks(false).load('{"upto":3}'); c.marks(true, 'aaaabbb'); assert.deepEqual([c.twice, c.counts], ['3', [3, 4]]);
});
test('b does not open while nothing is there, and the word stays as it was', () => {
  const f = counting(), { c } = f; c.walk(); f.go({ state: '0' }); f.go({ plate: ['0', 'b'] }); assert.equal(f.last('refused'), 'b'); assert.deepEqual([c.word, c.reading.at, f.count('step')], ['', '0', 0]);
  f.go({ state: '0' }); f.go({ plate: ['0', 'b'] }); assert.equal(f.count('refused'), 2, 'said again when he tries again'); f.go({ state: '0' }); f.walks('ab'); f.go({ plate: ['0', 'b'] }); assert.deepEqual([c.word, f.count('refused')], ['ab', 3]);
});
test('it gets one circle more, and is what the theory says each time', async () => {
  const f = counting(), { c } = f; assert.equal(differ(c.machine, chain(2)), null);
  assert.equal(await c.grow(), true); assert.equal(c.upto, 3); assert.equal(differ(c.machine, chain(3)), null); f.walks('aaabb'); c.end(); assert.equal(f.last('end').right, true, 'now it counts three'); f.walks('aaaabbb'); c.end(); assert.equal(f.last('end').right, false); assert.deepEqual(c.counts, [3, 4]);
  assert.equal(await c.grow(), true); assert.equal(await c.grow(), false, 'there is no place left'); assert.equal(differ(c.machine, chain(4)), null); const h = counting(), g = h.c; g.load(c.text()); assert.equal(g.upto, 4); assert.equal(differ(g.machine, chain(4)), null);
  for (const n of [3, 4, 2]) { g.load(JSON.stringify({ upto: n })); assert.deepEqual([g.upto, g.machine.states.length, differ(g.machine, chain(n))], [n, n + 2, null], 'from the beginning again it counts less'); }
  h.walks('aaabb'); g.end(); assert.equal(h.last('end').right, false); g.load('{"up'); assert.equal(g.upto, 2);
});

test('each lamp has room for three bold words side by side, the empty word too, and none lies on another or beside its lamp', () => {
  for (const [yes, no] of [[['bba', '', 'aa'], ['ab', 'bab']], [['aa', 'aaaa'], ['', 'a', 'aaa']]]) {
    const slips = [], D = createDiscs({ ...game, writing(o) { slips.push(o); return writing(); } }, placed(ENTRY, GROUND), { y: 1 }); slips.length = 0;
    for (const w of yes) D.hang(w, 'yes'); for (const w of no) D.hang(w, 'no');
    const words = [...yes, ...no]; assert.equal(slips.length, words.length, 'every word has found its place');
    const at = slips.map(o => ({ x0: o.on.position.x - o.w / 2, x1: o.on.position.x + o.w / 2, y0: o.on.position.y - o.h / 2, y1: o.on.position.y + o.h / 2 }));
    for (const [i, o] of slips.entries()) {
      o.draw({ text(t, x, y, { size, weight, wide }) { assert.equal(t, words[i] || 'ε'); assert.ok(size >= .8 && weight >= 800 && wide >= .3 * Math.max(1, words[i].length), t); } });
      assert.ok(o.h >= .6); assert.ok(i < yes.length ? at[i].x1 <= .01 : at[i].x0 >= -.01, `${words[i]} under its own lamp`);
      for (let j = 0; j < i; j++) assert.ok(at[i].x0 > at[j].x1 || at[i].x1 < at[j].x0 || at[i].y0 > at[j].y1 || at[i].y1 < at[j].y0, `${words[i]} lies on ${words[j]}`);
    }
  }
});

test('all sixteen drawings on the landing of the bakery, even before the last arrow', async () => {
  globalThis.matchMedia ??= () => ({ matches: false });
  document.addEventListener ??= () => {}; globalThis.addEventListener ??= () => {};
  const { FLOOR, VIEW } = await import('../src/courses/k25/town/drawing.js');
  const p = createDiscs(game, FLOOR, { y: 3.05, passes: false, see: VIEW }).plan;
  let n = 0;
  for (const path of ['0','01','02','012','021']) {
    const up = [...path].map(i => 'p' + i), last = up.at(-1), moves = up.slice(1).map((id,i) => [up[i], 'a', id]);
    for (const to of [null, ...up]) {
      const arrows = to ? [...moves, [last, 'a', to]] : moves;
      reads(p, up, arrows, to ? [] : [[last,'a']], path + ' to ' + to); n++;
      for (const q of p.states) if (!up.includes(q.id)) assert.ok(!p.crossed(q.id, arrows));
    }
  }
  assert.equal(n,16);
  for (const [x,z] of p.marks) {
    assert.ok(x > -4.5 && x < 4.65 && z >= 19.4 && z < 28.4 && (z < 25.6 || Math.abs(x) < 3.8), [x,z].join());
    for (const [a,b] of [[-3.7,20.3],[-4.1,24.12],[4.87,20.4]]) assert.ok(Math.hypot(x-a,z-b) > .4);
  }
  const thumbs = { top: 220/390-1, left: {x:-.58,y:.16}, right:{x:.62,y:-.21} };
  for (const aspect of [16/9,4/3,844/390,390/844]) assert.ok(p.fit(aspect,aspect<1?1:.52,null,aspect>2?thumbs:null).lens.far<30);
});
