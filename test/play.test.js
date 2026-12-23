/* The tool with which agents play (tools/play.mjs): the way it finds, its clock, and how it tells what it saw.
   The rest of it needs a browser: tools/turn.sh node tools/play.mjs tools/play/tour.mjs <folder> */
import assert from 'node:assert/strict';
import test from 'node:test';
import { box as solid } from '../src/engine/physics.js';
import { HEIGHT, drive, motor } from '../src/player/motor.js';
import { SPAWN, world as yard } from '../src/world/layout.js';
import { takeClock } from '../tools/play/kit/clock.js';
import { createHands } from '../tools/play/kit/hands.mjs';
import { JUMP, gap, route } from '../tools/play/kit/path.js';
import { createPlayer } from '../tools/play/kit/player.mjs';
import { lines, picture } from '../tools/play/kit/words.js';

const box = (tag, x0, x1, z0, z1, y1 = 3) => solid(x0, x1, z0, z1, 0, y1, { tag });
const room = (...more) => ({ solids: [box('wall', -5, 5, -5.2, -5), box('wall', -5, 5, 5, 5.2), box('wall', -5.2, -5, -5, 5), box('wall', 5, 5.2, -5, 5), ...more] });
const from = { x: 0, y: 0, z: 3 };

/** Follows the way as the tool does: along the lines, and jumping where it says so. */
function walk(world, start, legs) {
  const m = motor(start.x, start.z), b = m.body;
  for (const leg of legs) {
    if (leg.jump) {
      const { dx, dz, secs } = leg.jump, run = Math.round(secs * 60);
      for (let i = 0; i < run + 75 && !(i > run + 3 && b.grounded); i++) drive(m, world, { x: dx, z: dz, jump: i === run }, 1 / 60);
    } else for (let i = 0; i < 1200 && Math.hypot(leg.x - b.x, leg.z - b.z) > .06; i++) { const x = leg.x - b.x, z = leg.z - b.z, d = Math.hypot(x, z), k = Math.min(1, d * 4) / d; drive(m, world, { x: x * k, z: z * k }, 1 / 60); }
    for (let i = 0; i < 20; i++) drive(m, world, { x: 0, z: 0 }, 1 / 60);
  }
  return b;
}

test('an open floor is one straight line', () => {
  const { legs, length } = route(room(), from, { x: 3, z: -1 });
  assert.equal(legs.length, 1);
  assert.deepEqual([legs[0].x, legs[0].z], [3, -1]);
  assert.ok(Math.abs(length - 5) < .1);
});

test('it goes round a wall, through the gap, and the body fits there', () => {
  const world = room(box('fence', -5, 3.6, -.1, .1)), { legs, length } = route(world, from, { x: 0, z: -3 });
  assert.ok(length > 9, 'the only gap is far to the right');
  assert.ok(!legs.some(l => l.jump));
  const b = walk(world, from, legs);
  assert.ok(Math.hypot(b.x, b.z + 3) < .2, `it ended at ${b.x}, ${b.z}`);
});

test('it jumps only when there is no way round', () => {
  const low = box('bench', -5, 3.6, -.3, .3, HEIGHT * .7), across = box('bench', -5, 5, -.3, .3, HEIGHT * .7);
  assert.ok(!route(room(low), from, { x: 0, z: -3 }).legs.some(l => l.jump));
  const world = room(across), { legs } = route(world, from, { x: 0, z: -3 });
  assert.ok(legs.some(l => l.jump));
  const b = walk(world, from, legs);
  assert.ok(b.z < -2, `it ended at ${b.x}, ${b.z}`);
});

test('when there is no way it says what stands in it, and how near you get', () => {
  const r = route(room(box('gate', -5, 5, -.1, .1, JUMP + .5)), from, { x: 0, z: -3 });
  assert.equal(r.legs, null);
  assert.match(r.why, /«gate»/);
  assert.ok(r.nearest.away > 2.5 && r.nearest.away < 3.6);
  assert.match(route(room(), from, { x: 0, z: -9 }).why, /«wall»/);
});

test('a floor without an end, or a solid without a shape, does not eat the computer', () => {
  assert.match(route({ solids: [] , slide: (x, z) => Math.hypot(x - 50, z) < 3 ? [1, 0] : null }, from, { x: 50, z: 0 }, { most: 5000 }).why, /for ever/);
  assert.match(route({ solids: [{ tag: 'crate', x0: 0, x1: 1, z0: 0, z1: 1, y0: 0, y1: 1 }] }, from, { x: 0, z: -3 }).why, /«crate» has no shape/);
});

test('it keeps out of a circle, unless the circle is where you want to go', () => {
  const avoid = [{ x: 0, z: 0, r: 1 }], { legs } = route(room(), from, { x: 0, z: -3 }, { avoid });
  let at = from;
  for (const l of legs) { for (let k = 0; k <= 1; k += .05) assert.ok(Math.hypot(at.x + (l.x - at.x) * k, at.z + (l.z - at.z) * k) > .9); at = l; }
  assert.equal(route(room(), from, { x: 0, z: .2 }, { avoid }).legs.length, 1);
});

test('it keeps out of a rectangle too, up to its edge', () => {
  const door = { x: 0, z: 0, w: 4, d: 1 }, { legs } = route(room(), from, { x: 0, z: -3 }, { avoid: [door] });
  let at = from;
  for (const l of legs) { for (let k = 0; k <= 1; k += .02) { const x = at.x + (l.x - at.x) * k, z = at.z + (l.z - at.z) * k; assert.ok(Math.abs(x) >= 2 || Math.abs(z) >= .5, `${x}, ${z}`); } at = l; }
  assert.equal(route(room(), from, { x: 1.5, z: .2 }, { avoid: [door] }).legs.length, 1, 'unless that is where it goes');
  assert.equal(route(room(), { x: 1, y: 0, z: 0 }, { x: 1, z: -3 }, { avoid: [door] }).legs.length, 1, 'or where it stands');
});

test('gap: to a point and to a rectangle', () => {
  assert.equal(gap({ x: 0, z: 0 }, 3, 4), 5);
  assert.equal(gap({ x0: -1, x1: 1, z0: 0, z1: 0 }, .5, 2), 2);
  assert.equal(gap({ x0: -1, x1: 1, z0: -1, z1: 1 }, 0, 0), 0);
});

test('in the yard it reaches what can be reached, and not where the floor is wet', () => {
  const at = { x: SPAWN.x, y: 0, z: SPAWN.z };
  for (const [x, z] of [[2, 6.8], [5, -10.5], [-11.9, 3]]) assert.ok(route(yard, at, { x, z, near: .4 }).legs, `${x}, ${z}`);
  assert.equal(route(yard, at, { x: 18, z: 1 }).legs, null);
});

/** A window with only what the clock takes over. */
function page() {
  let t = 1000;
  const timers = [], w = { performance: { now: () => t }, setTimeout: f => { timers.push(f); return 1; }, setInterval: f => { timers.push(f); return 1; }, Math: { random: Math.random } };
  const clock = takeClock(w, 1);
  return { w, clock };
}

test('the clock rings everything that was due, in its order, at its time', () => {
  const { w, clock } = page(), heard = [];
  clock.hold();
  const start = w.performance.now();
  w.setTimeout(() => heard.push(['b', w.performance.now() - start]), 200);
  w.setTimeout(() => { heard.push(['a', w.performance.now() - start]); w.setTimeout(() => heard.push(['c', w.performance.now() - start]), 150); }, 100);
  const every = w.setInterval(() => heard.push(['i', w.performance.now() - start]), 110), gone = w.setTimeout(() => heard.push(['never']), 50);
  w.clearTimeout(gone);
  assert.deepEqual(heard, []);
  clock.pass(260);
  assert.deepEqual(heard, [['a', 100], ['i', 110], ['b', 200], ['i', 220], ['c', 250]]);
  w.clearInterval(every); clock.pass(1000);
  assert.equal(heard.length, 5);
  assert.equal(w.performance.now() - start, 1260);
});

test('a timer that asks for itself again at once does not stop the clock', () => {
  const { w, clock } = page();
  let n = 0;
  clock.hold();
  const again = () => { n++; w.setTimeout(again, 1e-13); };
  again(); clock.pass(50);
  assert.ok(n > 10 && n < 60, `${n} times`);
});

test('the same seed gives the same luck', () => {
  const a = page().w, b = page().w, five = w => Array.from({ length: 5 }, () => w.Math.random());
  const list = five(a);
  assert.deepEqual(list, five(b));
  assert.ok(list.every(v => v >= 0 && v < 1) && new Set(list).size === 5);
});

test('a mouse that was just caught turns the camera sideways only', async () => {
  /* As the browser does it: the first move counts from where the pointer was, here the button of the title. */
  let deaf = false, at = { x: 158, y: 510 };
  const heard = { x: 0, y: 0 }, s = { locked: true, fresh: true, turn: 1 };
  const page = { run: async () => [1280, 720], async mouse(type, x, y) { if (type === 'mouseReleased') { deaf = false; at = { x, y }; return; } if (!deaf) { heard.x += x - at.x; heard.y += y - at.y; } at = { x, y }; } };
  const hands = await createHands({ page, phone: false, pass: async () => {}, kit: async name => { assert.equal(name, 'centre'); deaf = true; s.fresh = false; } });
  await hands.turn(.3, 0, s);
  assert.ok(Math.abs(heard.x - .3 / .0024) < 1e-6 && heard.y === 0, `${heard.x}, ${heard.y}`);
  await hands.turn(.3, 0, s);
  assert.ok(Math.abs(heard.x - .6 / .0024) < 1e-6 && heard.y === 0);
});

test('travel begins a new count of lines, and heard keeps them all', async () => {
  /* A page that only knows how to talk. */
  const news = [], line = text => ({ kind: 'line', who: '', text }), now = { mode: 'play', name: 'yard', x: 0, z: 0, time: 0 };
  const run = async code => {
    if (code === '[innerWidth, innerHeight]') return [1280, 720];
    if (code.startsWith('void game.travel("gate"')) { news.push(line('behind the curtain'), { kind: 'place', name: 'gate' }, line('who goes there')); now.name = 'gate'; return; }
    if (code.startsWith('play.news(')) return { list: news.splice(0) };
    if (code.startsWith('play.now(')) return { ...now };
    return true;
  };
  const p = await createPlayer({ page: async () => ({ run, logs: [] }) }, '', { tell: () => {} }), texts = l => Array.from(l, o => o.text);
  news.push(line('in the yard')); await p.wait(1);
  await p.travel('gate');
  assert.deepEqual(texts(await p.read()), ['who goes there']);
  news.push(line('and then')); assert.deepEqual(texts(await p.read()), ['and then']);
  assert.deepEqual(texts(p.heard), ['in the yard', 'behind the curtain', 'who goes there', 'and then']);
});

test('talk and state in words', () => {
  assert.equal(lines([{ kind: 'line', who: 'Πορτιέρης', text: 'Όχι.' }, { kind: 'line', who: '', text: 'Χμ.' }]), 'Πορτιέρης: Όχι.\n(thinks): Χμ.');
  assert.equal(lines([{ kind: 'ask', who: 'Α', text: 'Ναι;', options: ['Ναι', 'Όχι'] }]), 'Α: Ναι;\n  1) Ναι\n  2) Όχι');
  const s = { place: 'k25/gate', mode: 'scene', time: 3, at: { x: 1, y: 0, z: 2 }, facing: 90, camera: { yaw: 90, pitch: 9 }, grounded: true, prompt: null, saying: null, asking: null,
    scenes: [{ id: 'meet', free: false }], bars: { skip: true }, panel: 'Λέξη: abba', labels: [{ text: 'q_0', look: 'state', x: 50, y: 40 }], toasts: [], menu: null,
    near: [{ id: 'lever', away: 1, way: 'N' }], far: [{ id: 'door', away: 5, way: 'S', off: true }], sounds: { step: 2 }, memory: { open: true } };
  const text = picture(s);
  for (const part of ['k25/gate · scene', 'meet · black bars, seen before', 'Λέξη: abba', 'q_0 (state) 50,40', 'lever 1 m', 'door 5 m S (not now)', 'step ×2', '{"open":true}']) assert.ok(text.includes(part), part);
});
