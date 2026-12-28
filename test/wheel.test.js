/* Nobody waits for a bucket. Use the same drive, moving floors and country as the browser, with a
   repeatable clock so that a missed step at the very end of a lap can be tried again. */
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { enter } from './kit/place.js';
import * as THREE from 'three';
import { act, motor, drive, freeze } from '../src/player/motor.js';
import { circle, floorAt, overlap } from '../src/engine/physics.js';
import { createRide, end, across, run } from '../src/courses/k25/wheel/ride.js';
import { hides, inWood } from '../src/courses/k25/wheel/lens.js';
import { here, local, phase, WHEEL, LEVEL, WATER, WAY, CHANNEL, SPANS, downstream, wade, LONG } from '../src/courses/k25/land/far/mill.js';
import { ground } from '../src/courses/k25/wheel/ground.js';
import { WATERMAN, LITTLE, COOK, GRANNY, HOLD } from '../src/courses/k25/wheel/lines.js';
import { createRoom } from '../src/courses/k25/wheel/room.js';
import { createPlace } from '../src/courses/k25/wheel/index.js';
import { OFFSET, REGIONS } from '../src/courses/k25/land/country.js';

const board = WHEEL.yaw + Math.PI, still = { x: 0, z: 0 };
/** He is in the first channel: between its walls, on its floor. The corners are cut a little for whoever sits. */
function inside(b, slack = .06) {
  const o = downstream(wade(b.x, b.z)), off = Math.hypot(b.x - o.x, b.z - o.z);
  assert.ok(off < 1.1 - b.r * .8 + slack, `${off.toFixed(2)} m from the middle of the channel at ${b.x.toFixed(1)}, ${b.z.toFixed(1)}`);
  assert.ok(Math.abs(b.y - o.y) < .06, `${(b.y - o.y).toFixed(2)} m over the floor of the channel at ${b.x.toFixed(1)}`);
}
function trial(n, [x, z] = here(-6.5, 20), y = ground(x, z)) {
  const dt = 1 / [20, 30, 60, 24][n % 4], m = motor(x, z, board, y), b = m.body, sounds = [];
  let ms = Math.abs(Math.sin(21.28 * n + 4.1) * 1e7), time = 0; const self = { also: null };   /* also: a friend who stands in his way */
  const ride = createRide({ clock: () => phase(ms), sound: name => sounds.push(name) });
  function go(until, direction = () => null, seconds = 45) {
    for (let limit = time + seconds; time < limit; time += dt) {
      ms += dt * 1000;
      const a = direction();
      drive(m, ride.world, typeof a === 'number' ? { x: Math.sin(a), z: Math.cos(a), dash: n % 3 === 1 } : a ?? still, dt, self.also);
      ride.after(m);
      assert.ok(b.y >= -.26 && Number.isFinite(b.x + b.y + b.z), 'below the bed');
      if (until()) return time;
    }
    assert.fail('stuck on lap ' + n + ' at ' + [b.x, b.y, b.z].map(v => v.toFixed(2)));
  }
  return Object.assign(self, { m, b, ride, go, sounds, wait(secs) { ms += secs * 1000; } });
}

test('a hundred starts by either way down, from a walk or at a run, including twenty frames a second', () => {
  for (let n = 0; n < 100; n++) for (const dive of [true, false]) {
    const { m, go, b, ride, sounds } = trial(n); let fast = 0;
    const up = go(() => b.floor?.bucket, () => board, 6);
    /* Over the side of the tray, a moment before it tips, or into the channel. */
    const top = go(() => dive ? b.floor?.a > 2.92 : ride.rushing, dive ? undefined : () => board, 11);
    assert.ok(top - up > (dive ? 6 : 7) && top - up < 10, `${top - up}`);
    if (dive) {
      let jump = true;
      go(() => b.grounded && b.y < WATER, () => {
        const [x, z] = here(.6, .8), want = { x, z, jump }; jump = false; return want;
      }, 3);
      assert.ok(sounds.includes('dive'));
    } else {
      /* He sits down as soon as he is in the water, and all of it takes ten seconds: slow at first, and then really fast. His hands are full, whatever he presses. */
      const speed = ride.rushing, down = go(() => { if (ride.rushing) { inside(b); assert.ok(m.doing?.name === 'sit'); fast = Math.max(fast, ride.rushing); } return !ride.rushing; }, () => n % 2 ? { x: 1, z: 0, jump: true } : board, 12);
      assert.ok(down - top >= 9 && down - top <= 11, `${(down - top).toFixed(2)} s`); assert.ok(speed < 4 && fast > 12, `${speed} ${fast}`);
      go(() => b.grounded && !m.doing && m.speed < .1, undefined, 1.5);
      assert.ok(b.x > 87 && b.x < 92 && b.z > -11 && b.z < -5, `he stands in the cistern, ${b.x} ${b.z}`); assert.equal(b.y, LEVEL); assert.equal(m.bank, 0);
      assert.ok(Math.hypot(b.x - 86, b.z + 3.4) < 8, 'a few steps from the second slide');
      const slide = go(() => ride.slide, () => Math.atan2(85.7 - b.x, -2.7 - b.z), 4);
      const back = go(() => b.grounded && b.y < WATER, undefined, 11);
      assert.ok(back - slide >= 9 && back - slide < 10);
    }
    assert.ok(sounds.includes('splash'));
  }
});

/* 28/12/2026, «the little kid climbing the wheel and jumping off can walk through objects like when he falls and when he walks out of the lake». */
test('the boy goes through nothing on his whole round: not as he falls, not in the water, not up the bank and not on the steps', async () => {
  const { round, turnOf, aside, asides, FATHER } = await import('../src/courses/k25/wheel/people.js'), g = await enter(await import('../src/courses/k25/wheel/index.js'), { name: 'k25/wheel' });
  const solids = g.place.world.solids.filter(s => !s.veil && !s.air && s.tag !== 'actor'), RATE = Math.PI * 2 / WHEEL.period, trays = secs => i => ({ a: phase(secs * 1000) + i * Math.PI * 2 / WHEEL.count }), through = new Map(); let was = null, wet = 0, dry = 0;
  const start = 5000 * WHEEL.period;
  for (let secs = 0; secs < 40; secs += 1 / 60) {
    const now = start + secs, { tray, secs: t } = turnOf(now), a = trays(now)(tray).a, q = { u: -Math.sin(a) * WHEEL.radius, y: WHEEL.y - Math.cos(a) * WHEEL.radius }, p = round(t, q), [u, v] = local(p.x, p.z), at = `${t.toFixed(1)} s, at ${u.toFixed(1)}, ${v.toFixed(1)}, ${p.y.toFixed(1)} high`;
    for (const s of solids) if (p.y + .12 < s.y1 && p.y + 1.05 > s.y0 && overlap(s, p.x, p.z, .2) && !through.has(s)) through.set(s, at);
    assert.ok(p.y > ground(p.x, p.z) - .05, `under the ground after ${at}`);
    if (was) { const d = Math.hypot(p.x - was.x, p.y - was.y, p.z - was.z); assert.ok(d < .36, `${(d * 60).toFixed(1)} m/s after ${at}`); if (!p.ride && !was.ride && p.y > WATER && was.y > WATER) assert.ok(d * 60 < 3.6, `he runs like the wind after ${at}`); }
    if (p.y < WATER && ground(p.x, p.z) < WATER) wet++; else if (!p.ride) dry++;
    was = p;
  }
  assert.deepEqual([...through.values()], []); assert.ok(wet > 200 && dry > 300);
  /* Nor through anybody who stands there: his father, the player on the bank, on the steps, on the deck. */
  const spots = [[-2, 15.6], [-3.9, 18.4], [-5.6, 20.3], [-5.6, 17], [-5.2, 16], [-6, 9], [-5.6, 5], [-6.5, 1.6]].map(([u, v]) => { const [x, z] = here(u, v); return { x, z, y: Math.max(ground(x, z), v < 19 && u < -4.95 ? Math.min(2.6, 1.16 + (19 - v) * .348) : 0) }; });
  for (const who of [...spots, FATHER]) {
    let before = null;
    for (let t = 0; t < 32; t += 1 / 60) {
      const p = round(t, { u: 1, y: 23 }); if (p.foot === undefined) { before = null; continue; }
      const [du, dv] = aside(p.foot, p.y, who), [u0, v0] = local(p.x, p.z), u = u0 + du, v = v0 + dv, [a, b] = local(who.x, who.z), d = Math.hypot(u - a, v - b), at = `${u.toFixed(2)}, ${v.toFixed(1)}, somebody at ${a.toFixed(1)}, ${b.toFixed(1)}`;
      if (Math.abs(p.y - who.y) < 1.2) assert.ok(d > .55, `${d.toFixed(2)} m from him at ${at}`);
      if (v0 < 18.8 && Math.abs(u0 + 5.58) < .02) assert.ok(Math.abs(u + 6.5) < (v < 14.5 && v > 4 ? 1.36 : 1.56), `in the rail, or beside the steps, at ${at}`);
      if (before) assert.ok(Math.hypot(u - before[0], v - before[1]) < .2, `he jumps aside at ${at}`); before = [u, v];
    }
  }
  /* And when grandma stands behind the player, on that very path of his. */
  const way = []; for (let t = 0; t < 32; t += 1 / 60) { const p = round(t, { u: 1, y: 23 }); if (p.foot !== undefined) way.push(p); }
  for (let m = 3; m < 26; m += 1.5) {
    const pair = [m, m + 1.6].map(at => way.find(p => p.foot >= at)).filter(Boolean); let before = null;
    for (const p of way) {
      const [du, dv] = asides(p.foot, p.y, pair), [u0, v0] = local(p.x, p.z), u = u0 + du, v = v0 + dv, at = `${u.toFixed(2)}, ${v.toFixed(1)}, the two from ${m} m on`;
      for (const who of pair) { const [a, b] = local(who.x, who.z), d = Math.hypot(u - a, v - b); if (Math.abs(p.y - who.y) < 1.2) assert.ok(d > .5, `${d.toFixed(2)} m from one of them at ${at}`); }
      if (v0 < 18.8 && Math.abs(u0 + 5.58) < .02) assert.ok(Math.abs(u + 6.5) < (v < 14.5 && v > 4 ? 1.36 : 1.56), `in the rail, or beside the steps, at ${at}`);
      if (before) assert.ok(Math.hypot(u - before[0], v - before[1]) < .25, `he jumps aside at ${at}`); before = [u, v];
    }
  }
  /* Round after round there is a tray before him when he steps in, and it is another one. */
  const seen = new Set(); for (let n = 0; n < 15; n++) { const T = start + n * WHEEL.period * (1 + 8 / 15) + .01, { tray, secs: t } = turnOf(T), next = turnOf(T + (WHEEL.period * (1 + 8 / 15) - t) + .005), a = trays(T + (WHEEL.period * (1 + 8 / 15) - t) + .005)(next.tray).a % (Math.PI * 2); assert.ok(Math.abs(a - .63) < .01 && next.secs < .02, `${a}`); seen.add(next.tray); }
  assert.equal(seen.size, 15); g.leave();
});

/* 28/12/2026, «on the slide I am glitching a bit as I slide down second slide»: its floor is a stair for whoever walks in it, and for a day he was thrown up by every step of it. */
test('down the second slide he goes as smoothly as the water, and whoever walks in it afterwards still has a floor', () => {
  for (const n of [0, 1, 2, 3]) {
    const { go, b, ride } = trial(n, [86.2, -4.1], LEVEL), way = [], dt = 1 / [20, 30, 60, 24][n];
    go(() => ride.slide, () => 0, 3); go(() => { if (ride.slide) way.push([b.x, b.y, b.z]); return !ride.slide; }, undefined, 11);
    const v = way.slice(1).map((p, i) => p.map((x, k) => (x - way[i][k]) / dt)), jerk = v.slice(1).map((p, i) => Math.hypot(...p.map((x, k) => x - v[i][k]))).slice(3), felt = jerk.filter(x => x > .8).length;
    assert.ok(way.length * dt > 8.5 && felt <= 12, `${felt} times his speed changes at once by more than .8 m/s: its nine corners do that, and no more`);
    go(() => b.grounded && b.y < WATER, undefined, 4); go(() => true, undefined, 1);
    assert.ok(Math.abs(floorAt(ride.world, 60, 9.2, .2, 11) - 10.5) < .3, 'the floor of the slide is there again');
  }
});

test('one jump at the tip sends the same rider under the axle and round again', () => {
  for (let n = 0; n < 12; n++) {
    const { go, b } = trial(n);
    go(() => b.floor?.bucket, () => board);
    const seat = b.floor;
    go(() => seat.a > 3.08);
    go(() => !b.grounded, () => ({ ...still, jump: true }), .15);
    go(() => b.grounded, undefined, 1);
    assert.equal(b.floor, seat);
    go(() => b.y < WATER, undefined, 11);
    go(() => b.y > 20, undefined, 10);
    assert.equal(b.floor, seat);
  }
});

test('the channel goes down from the wheel to the cistern, and there is a floor under its water all the way', () => {
  const { ride } = trial(0); let last = Infinity;
  assert.ok(CHANNEL[0][2] > LEVEL + 1 && CHANNEL[0][2] < 22.4, 'under the tray, and high enough to go down');
  for (let d = .3; d < LONG - .3; d += .21) {
    const o = downstream(d); assert.ok(o.y <= last + 1e-9); last = o.y;
    for (const w of [-.7, 0, .7]) { const y = floorAt(ride.world, o.x - w * Math.cos(o.yaw), o.z + w * Math.sin(o.yaw), .27, o.y + .1); assert.ok(Math.abs(y - o.y) < .05, `${d.toFixed(1)} m down, ${w} aside: ${(y - o.y).toFixed(3)}`); }
  }
  assert.ok(Math.abs(last - LEVEL) < .03);
});

test('whoever comes up the channel on foot from the cistern walks to the wheel, and the water takes him back, standing', () => {
  for (const n of [0, 1, 2]) {
    const { go, b, ride } = trial(n, [87, -8.8], LEVEL);
    const ahead = () => { const o = downstream(wade(b.x, b.z) - 2.5); return Math.atan2(o.x - b.x, o.z - b.z); };
    go(() => { assert.ok(!ride.rushing); return wade(b.x, b.z) < 5; }, ahead, 60); assert.ok(b.y > LEVEL + 1); inside(b, .1);
    go(() => { assert.ok(!ride.rushing); return b.x > 87.8; }, undefined, 60); assert.ok(Math.abs(b.y - LEVEL) < .03);
  }
});

test('nothing leaves him hanging in the first slide: a menu, a word, a friend in the way, a push, or somebody who puts him elsewhere', () => {
  const start = n => { const t = trial(n); t.go(() => t.ride.rushing, () => board, 14); t.go(() => wade(t.b.x, t.b.z) > 25); return t; };
  const lands = t => { t.go(() => { if (t.ride.rushing) inside(t.b); return !t.ride.rushing; }, undefined, 11); t.go(() => t.b.grounded && !t.m.doing && t.m.speed < .1, undefined, 2); assert.ok(t.b.x > 87 && t.b.y === LEVEL); assert.ok(!t.ride.world.rafts.some(r => !r.bucket && !r.channel), 'the floor he sat on is gone'); };
  /* The menu, or the book: a minute goes by, and nobody drives him. */
  { const t = start(2), { x } = t.b; t.wait(61); t.go(() => true); assert.ok(t.b.x - x < 1); lands(t); }
  { const t = start(3); act(t.m, 'cheer'); t.go(() => t.m.doing?.name === 'sit', undefined, .2); lands(t); }
  { const t = start(1); freeze(t.m, 'calm'); lands(t); freeze(t.m, false); }
  { const t = start(2); t.m.body.vx = -9; t.m.body.vy = 4; t.m.body.grounded = false; lands(t); }
  { const t = start(2), o = downstream(40), wall = circle(o.x, o.z, .3, o.y, o.y + 1.6); t.also = [wall]; lands(t); }
  { const t = start(2); t.b.x = -20; t.b.z = 25; t.b.y = ground(-20, 25); t.b.floor = null; t.go(() => !t.ride.rushing, undefined, .1); t.go(() => !t.m.doing, undefined, 1); assert.ok(Math.hypot(t.b.x + 20, t.b.z - 25) < 1); assert.equal(t.m.bank, 0); t.go(() => t.b.x > -18, () => Math.PI / 2, 2); }
  { const t = start(2); t.ride.reset(); assert.equal(t.ride.rushing, 0); assert.ok(!t.ride.world.rafts.some(r => !r.bucket && !r.channel)); }
});

test('a way back from either side of every arch, from the wheel and from the steps', () => {
  const points = [];
  for (let i = 0; i <= 2 * SPANS; i++) for (const s of [-1, 1]) points.push(across(run * i / (2 * SPANS), 2 * s));
  for (let i = -11; i <= 11; i++) for (const s of [-1, 1]) points.push(here(i, s * 2.4));
  for (const [i, p] of points.entries()) {
    const { go, b, m } = trial(i, p, 24);
    b.grounded = false;
    go(() => b.grounded, undefined, 3);
    const y = b.y;
    assert.ok(y >= ground(b.x, b.z) - .001);
    go(() => !m.doing && b.grounded, undefined, 2.5);
    assert.ok(Math.hypot(b.x, b.z) < 120);
  }
});

test('a running fall cannot get out behind the hedges, across the ditch or over the garden wall', () => {
  for (let i = 0; i < 32; i++) {
    const x = -86 + i * 6.3, z = -46 + i * 3.1;
    for (const [a, c, yaw] of [[x, -47, Math.PI], [x, 51, 0], [-87, z, -Math.PI / 2], [113, z, Math.PI / 2]]) {
      const { b, go } = trial(3 * i + 1, [a, c], ground(a, c) + 22);
      b.grounded = false;
      go(() => b.grounded, () => yaw, 3);
      assert.ok(b.x >= -92 && b.x <= 114 && b.z >= -48 && b.z <= 52);
    }
  }
});

test('a friend on a delayed connection has both feet on a visible bucket, with room for a neighbour', () => {
  const { ride } = trial(3);
  for (let i = 0; i < 200; i++) {
    ride.turn(phase(i * 103));
    const a = ride.buckets[0], [x, z] = here(a.u + .65, .34), old = { x, y: a.y, z, act: 'idle' };
    ride.turn(phase(i * 103 + 436));
    const now = ride.world.passenger(old);
    assert.ok(now.riding);
    const seat = ride.buckets.find(q => q.y === now.y);
    assert.ok(seat && Math.abs(local(now.x, now.z)[0] - seat.u) <= 1.5);
    assert.equal(ride.world.passenger({ ...old, act: 'jump' }).riding, undefined);
  }
});

test('the two fish and the cook answer with the seven lines in the book, and the bell and the seat work', async t => {
  t.mock.method(Date, 'now', () => 4000);
  const script = await readFile(new URL('../docs/script-wheel.md', import.meta.url), 'utf8');
  const g = await enter({ createPlace }, { name: 'k25/wheel', shared: { plate: 2 } });
  assert.equal(g.hero.carrying?.name, '7:12'); g.leave(); assert.ok(!g.hero.carrying); await g.back();
  assert.equal(g.hero.carrying?.name, '7:12');
  async function talk(g, id, lines) {
    for (const text of lines) {
      const spot = g.place.spots.find(s => s.id === id);
      assert.ok(spot, id);
      const a = spot.who;
      g.stand(a.x - 1.12, a.z, Math.PI / 2, a.y);
      if (id === 'cook') { await g.run(1); await g.read(); await g.run(1.25); }
      assert.equal(g.here()?.id, id);
      await g.act();
      assert.equal(g.talking?.text, text);
      assert.ok(script.includes(text));
      await g.act(); await g.run(.3);
    }
  }
  await g.run(.12);
  await talk(g, 'waterman', WATERMAN);
  await talk(g, 'little', LITTLE);
  for (const text of [...GRANNY, HOLD]) assert.ok(script.includes(`- ${text}\n`), text);
  let bell = 0;
  g.game.sound = name => { if (name === 'race') bell++; };
  g.stand(90.5, -10.7, Math.PI, LEVEL); await g.act();
  assert.equal(bell, 1);
  g.stand(93, -7.5, Math.PI / 2, LEVEL); await g.act();
  assert.equal(g.here()?.id, 'up');
  await g.act(); assert.equal(g.hero.y, LEVEL); g.leave();
  const plain = await enter(await import('../src/courses/k25/plain/index.js'), { name: 'k25/plain', mem: { entered: true } });
  await plain.read(); await talk(plain, 'cook', COOK); plain.leave();
});

test('late positions go through the ordinary line and still give a solid neighbour both up here and in the watercourse', async () => {
  const { createOthers } = await import('../src/online/others.js'), { pack } = await import('../src/online/line.js');
  const ride = createRide(), remote = motor(0, 0), me = motor(0, 0);
  let t = 0;
  const players = createOthers({ now: () => t });
  players.enter({ world: ride.world, scene: new THREE.Scene() });
  players.hear(['you', 7]); players.hear(['in', 9, 0, 'k25/wheel', 'Α']);
  for (const up of [true, false]) {
    const yaw = up ? WHEEL.yaw + Math.PI / 2 : end.yaw, x = Math.sin(yaw), z = Math.cos(yaw);
    for (let i = 0; i < 80; i++) {
      t += 50;
      ride.turn(phase(t + 3000));
      const q = up ? ride.buckets[0] : { x: 45, y: downstream(wade(45, -.55)).y, z: -.55 };
      Object.assign(remote.body, { x: q.x, y: q.y, z: q.z });
      if (!(i % 3)) players.hear([9, ...pack(remote, { free: true }, t)]);
      ride.turn(phase(t + 3250));
      const near = up ? ride.buckets[0] : q, dist = i === 79 ? .65 : 1.2;
      Object.assign(me.body, { x: near.x - dist * x, y: near.y, z: near.z - dist * z });
      players.show(.05, me.body, { eye: { x: near.x, y: near.y + 2, z: near.z + 5 } });
      const friend = players.all.get(9);
      if (i > 12 && up) {
        assert.ok(friend.on);
        assert.ok(ride.buckets.some(a => Math.abs(a.y - friend.s.y) < .001));
      }
      const walls = players.meet(me, { x, z }, .05);
      if (i === 79) assert.equal(walls?.length, 1);
    }
  }
  players.hear([]);
});

test('a friend who comes down the first slide sits in it, between its walls, for whoever looks on', async () => {
  const { createOthers } = await import('../src/online/others.js'), { pack } = await import('../src/online/line.js'), { standing } = await import('../src/online/word.js');
  const { go, m, ride } = trial(2); go(() => ride.rushing, () => board, 14);
  let t = 0, sat = 0, next = 0; const players = createOthers({ now: () => t }), me = { x: 45, y: 1, z: 20, yaw: 0 };
  players.enter({ world: createRide().world, scene: new THREE.Scene() }); players.hear(['you', 7]); players.hear(['in', 9, 0, 'k25/wheel', 'Α']);
  go(() => {
    t += 1000 / 60; if (t >= next) { next += 120; const a = pack(m, { free: false }, Math.round(t)); assert.ok(standing(a)); players.hear([9, ...a]); }
    players.show(1 / 60, me, { eye: { x: 45, y: 24, z: 20 } });
    const v = players.all.get(9); if (t > 1200 && ride.rushing) { assert.equal(v.s.doing, 'sit'); assert.ok(v.on); assert.ok(!v.s.riding); inside({ ...v.s, r: .34 }, .1); sat++; }
    return !ride.rushing;
  }, undefined, 12);
  assert.ok(sat > 400); players.hear([]);
});

test('for a whole ride the lens is in no wood, and no beam hides him for longer than a moment, wherever one looks', async t => {
  let g = null; const base = 1e6; t.mock.method(Date, 'now', () => base + (g ? g.time * 1000 : 0));
  g = await enter({ createPlace }, { name: 'k25/wheel' });
  const { ride } = g.probe, m = g.game.motor, c = g.game.camera, eye = g.game.view.camera.position, wrap = a => Math.atan2(Math.sin(a), Math.cos(a)), [x, z] = here(-6.5, 3.2), [dx, dz] = here(0, -1);
  for (const turned of [null, ...Array.from({ length: 12 }, (_, i) => i * Math.PI / 6)]) {
    g.stand(x, z, board, 2.6); for (let i = 0; i < 80 && !m.body.floor?.bucket; i++) await g.push(dx, dz, .05);
    assert.ok(m.body.floor?.bucket);
    if (turned !== null) { c.yaw = WHEEL.yaw + turned; c.idle = 0; }
    let hidden = 0, wood = 0, was = null;
    await g.run(8.4, () => {
      const b = m.body; if (!b.floor?.bucket) return true;
      hidden = hides(eye, b, ride.angle) > 3 ? hidden + 1 : 0; wood = inWood(eye, ride.angle, .12) ? wood + 1 : 0;
      assert.ok(hidden <= (turned === null ? 6 : 18), `${turned}: behind a beam for ${hidden / 30} s`); assert.ok(wood <= (turned === null ? 0 : 9), `${turned}: in the wood for ${wood / 30} s`);
      if (was) { assert.ok(Math.abs(wrap(c.yaw - was.yaw)) * 30 < 1.05, `${turned}: the lens turns by ${Math.abs(wrap(c.yaw - was.yaw)) * 30} a second`); assert.ok(eye.distanceTo(was.at) < .75, `${turned}: the lens jumps ${eye.distanceTo(was.at)}`); }
      was = { yaw: c.yaw, at: eye.clone() };
    });
    if (turned === null || turned === Math.PI) {
      /* Then he slides: it goes round the bend with him in one sweep, also when he has just touched the camera, and is behind him over the arches. */
      assert.ok(await g.until(() => ride.rushing, 3)); await g.run(.7); if (turned !== null) c.idle = 0; let last = c.yaw, back = 0;
      await g.run(4, () => { const by = wrap(c.yaw - last); last = c.yaw; back += Math.min(0, by); assert.ok(Math.abs(by) * 30 < 1.8, `${by * 30} a second in the bend`); });
      assert.ok(back > -.25, `it swings back by ${back}`); assert.ok(Math.abs(wrap(c.yaw - end.yaw)) < .15); assert.ok(await g.until(() => !ride.rushing && m.body.grounded && !m.doing, 9)); assert.equal(m.body.y, LEVEL);
    }
    await g.run(1);
  }
  /* Whoever jumps at the tip goes round once more, down the other side and through the pool. */
  const { world } = g.place, before = world.beforeDrive; let hop = false;
  world.beforeDrive = (m, want, dt) => before(m, { ...want, jump: hop }, dt);
  g.stand(x, z, board, 2.6); for (let i = 0; i < 80 && !m.body.floor?.bucket; i++) await g.push(dx, dz, .05);
  let hidden = 0, wood = 0, was = null, done = 0;
  await g.run(26, () => {
    const b = m.body, a = b.floor?.a; hop = a > 2.95 && a < 3.1; if (a > 3.3) done = Math.max(done, a); if (done > 6 && a > 1.5 && a < 2) return true;
    hidden = hides(eye, b, ride.angle) > 3 ? hidden + 1 : 0; wood = inWood(eye, ride.angle, .1) ? wood + 1 : 0; assert.ok(hidden <= 20, `at ${a}: behind a beam for ${hidden / 30} s`); assert.ok(wood <= 6, `at ${a}: in the wood`);
    if (was) { assert.ok(Math.abs(wrap(c.yaw - was.yaw)) * 30 < 1.05); assert.ok(eye.distanceTo(was.at) < .75, `at ${a}: the lens jumps ${eye.distanceTo(was.at)}`); } was = { yaw: c.yaw, at: eye.clone() };
  });
  assert.ok(done > 6 && m.body.floor?.bucket, 'round once more'); world.beforeDrive = before;
  g.leave();
});

test('left alone, the lens has him in the clear on the way up wherever he stands in his tray, also when he comes round a second time', async t => {
  let g = null; const base = 1e6; t.mock.method(Date, 'now', () => base + (g ? g.time * 1000 : 0));
  g = await enter({ createPlace }, { name: 'k25/wheel' });
  const { ride } = g.probe, m = g.game.motor, eye = g.game.view.camera.position, [x, z] = here(-6.5, 3.2), [dx, dz] = here(0, -1);
  for (const [du, dv] of [[-1, 0], [0, 0], [0, .5], [.5, -.5], [1, .5]]) {
    g.stand(x, z, board, 2.6); for (let i = 0; i < 80 && !m.body.floor?.bucket; i++) await g.push(dx, dz, .05);
    const q = m.body.floor, [ox, oz] = here(du, dv); m.body.x = q.x + ox; m.body.z = q.z + oz;
    let hidden = 0, all = 0;
    await g.run(8.4, () => {
      const b = m.body; if (!b.floor?.bucket) return true;
      const h = hides(eye, b, ride.angle) > 2; hidden = h ? hidden + 1 : 0; all += h;
      assert.ok(hidden <= 18, `${du}, ${dv}, at ${b.floor.a.toFixed(1)}: half of him behind a beam for ${(hidden / 30).toFixed(1)} s`);
      if (b.floor.a > 1.4) assert.equal(h, false, `${du}, ${dv}, at ${b.floor.a.toFixed(1)}: behind a beam in the upper half`);
    });
    assert.ok(all < 24); assert.ok(await g.until(() => !m.body.floor?.bucket && m.body.grounded, 3)); await g.run(.5);
  }
  /* He jumps at the tip and stays in: down the other side, through the pool, and up once more. */
  const { world } = g.place, before = world.beforeDrive; let hop = false, round = false, seen = 0;
  world.beforeDrive = (m, want, dt) => before(m, { ...want, jump: hop }, dt);
  g.stand(x, z, board, 2.6); for (let i = 0; i < 80 && !m.body.floor?.bucket; i++) await g.push(dx, dz, .05);
  await g.run(28, () => {
    const b = m.body, a = b.floor?.a; hop = !round && a > 2.95 && a < 3.1; if (!round && a > 4) { const q = b.floor, [ox, oz] = here(.5, -.5); b.x = q.x + ox; b.z = q.z + oz; round = true; }
    if (round && a > 1.4 && a < 3) { seen++; assert.ok(hides(eye, b, ride.angle) < 3, `the second time, at ${a.toFixed(1)}: behind a beam`); }
    return round && a > 3 && a < 3.2;
  });
  assert.ok(seen > 100, 'round once more'); world.beforeDrive = before;
  g.leave();
});

test('nothing of the wheel dissolves: not its rims, its trays, its trestles and its landing, nor their lines', async () => {
  const room = await createRoom({ shared: { lit: {} }, view: { camera: new THREE.PerspectiveCamera() } }), goes = [], code = m => { const s = { vertexShader: m.vertexShader ?? '', fragmentShader: m.fragmentShader ?? 'void main() {\n#include <color_fragment>', uniforms: {} }; if (!m.isShaderMaterial) m.onBeforeCompile(s); return s.fragmentShader; };
  for (const name of ['the wheel', 'fifteen buckets', 'plain plank', 'plain stone', 'plain flag']) { const o = room.scene.getObjectByName(name); assert.ok(o, name); assert.ok(!o.material.userData.fades && !/discard/.test(code(o.material)) && !o.material.transparent, name); }
  room.scene.traverse(o => { if (o.material?.userData?.fades) goes.push(o); });
  /* What grows, and nothing else: no triangle of it is where the wheel, the landing or the channel is. */
  assert.deepEqual([...new Set(goes.map(o => o.material.name))].filter(n => !['plain leaves', 'plain bark', 'plain stem', 'plain outlines', 'plain hull'].includes(n)), []);
  for (const o of goes) { const p = o.geometry.attributes.position; for (let i = 0; i < p.count; i++) { const [u, v] = local(p.getX(i), p.getZ(i)); assert.ok(Math.abs(u) > 12 || v < -4 || v > 14.5 || p.getY(i) < 2.2, `${o.material.name} at ${u.toFixed(1)}, ${v.toFixed(1)}`); } }
  const built = []; room.scene.traverse(o => { if (o.material?.name === 'plain outlines' && !o.material.userData.fades) built.push(o); });
  assert.equal(built.length, 1);
});

test('both bridges and the path between them can be walked all the way to the steps', () => {
  for (const n of [0, 1]) {
    const { go, b } = trial(n, [-91, 20], 1.08);
    for (const [x, z] of WAY) go(() => Math.hypot(b.x - x, b.z - z) < .42, () => Math.atan2(x - b.x, z - b.z), 7);
    assert.ok(b.y > 2.2);
  }
});

test('one wheel on both sides of the ditch, with its pins on the same clock and its far end in the hill', async t => {
  t.mock.method(Date, 'now', () => 8123);
  const scene = new THREE.Scene(), { createCountry } = await import('../src/courses/k25/land/country.js');
  const far = createCountry('k25/plain', { scene, lit: () => ({ tolls: true }) });
  far.tick(1);
  const off = OFFSET['k25/wheel'], plain = OFFSET['k25/plain'], rim = scene.getObjectByName('far near wheel');
  assert.equal(rim.userData.chunk.of, 1 << REGIONS.indexOf('wheel'));
  assert.deepEqual(rim.position.toArray(), [off.x, WHEEL.y, off.z]);
  assert.equal(rim.rotation.y, WHEEL.yaw);
  assert.deepEqual([off.x + WAY[0][0] - plain.x, off.z + WAY[0][1] - plain.z], [72.4, 36]);
  assert.deepEqual(CHANNEL.at(-1), [88, -9]);
  /* The channel that one sees from afar comes down as the real one does. */
  { const at = off.x + CHANNEL.at(-2)[0], p = []; scene.traverse(o => { const a = o.geometry?.attributes?.position; if (a) for (let i = 0; i < a.count; i++) if (Math.hypot(a.getX(i) - at, a.getZ(i) - off.z - CHANNEL.at(-2)[1]) < 1.4) p.push(a.getY(i)); }); assert.ok(p.some(y => Math.abs(y - CHANNEL.at(-2)[2] - .42) < .01), 'its water at the bend'); }
  assert.equal(SPANS, 7);
  const room = await createRoom({ view: { camera: new THREE.PerspectiveCamera() } });
  room.update(0, 1);
  assert.equal(room.scene.getObjectByName('far near wheel'), undefined);
  const trays = room.scene.getObjectByName('fifteen buckets');
  assert.equal(trays.count, 15);
  for (const [i, q] of room.ride.buckets.entries()) {
    const m = new THREE.Matrix4(), pin = new THREE.Vector3(0, -WHEEL.radius, 0);
    trays.getMatrixAt(i, m);
    pin.applyAxisAngle(new THREE.Vector3(0, 0, 1), -i * Math.PI * 2 / trays.count).applyMatrix4(rim.matrix);
    pin.sub(new THREE.Vector3(off.x, 0, off.z));
    assert.ok(pin.distanceTo(new THREE.Vector3(q.x, q.y, q.z)) < 1e-5);
    assert.ok(pin.distanceTo(new THREE.Vector3().setFromMatrixPosition(m)) < 1e-5);
  }
});

test('looking around from the rim, arches, slide and orchards stays within the room and country allowance', async () => {
  const camera = new THREE.PerspectiveCamera(55, 16 / 9, .1, 1200), frustum = new THREE.Frustum(), matrix = new THREE.Matrix4();
  const r = await createRoom({ shared: { lit: { tolls: true } }, view: { camera } }), { scene } = r;
  r.update(0, 1); scene.updateMatrixWorld(true);
  for (const spot of [[-90, 4, 20], [-87, 4, 21], [-13, 5, 0], [0, 26, 0], [10, 23, 4], [32, 23, 1], [60, 13, 9], [75, 19, 12],
    [88, 23, -14], [97, 24, -6], [99, 26, -18], [108, 27, -37], [114, 29.56, -27], [114, 29, -12], [112, 33, 30]]) {
    const beside = spot[0] < -88;
    scene.userData.aside(beside, 60);
    camera.position.set(...spot);
    for (let a = 0; a < 360; a += 5) for (const pitch of [0, .15, .28, .6]) {
      camera.rotation.set(-pitch, Math.PI + a * Math.PI / 180, 0, 'YXZ'); camera.updateMatrixWorld();
      scene.onBeforeRender({ domElement: { height: 720 } }, scene, camera);
      frustum.setFromProjectionMatrix(matrix.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse));
      let calls = 0, triangles = 0;
      scene.traverseVisible(o => {
        if (!o.geometry || !o.layers.test(camera.layers) || o.frustumCulled && !frustum.intersectsObject(o)) return;
        const g = o.geometry;
        calls++;
        if (o.isMesh) triangles += Math.min(g.index?.count ?? g.attributes.position.count, g.drawRange.count) / 3 * (o.count ?? 1);
      });
      assert.ok(calls <= (beside ? 40 : 120) && triangles <= (beside ? 6000 : 16500), [spot, a, pitch, calls, triangles].join(' '));
    }
  }
});

test('the last wheat before the stream gives way too: it stands on both sides of the path, and not on it', async () => {
  const { WAY, sections } = await import('../src/courses/k25/land/far/mill.js'), room = await createRoom({ shared: { lit: {} }, view: { camera: new THREE.PerspectiveCamera() } }), path = sections(WAY), on = (j, w) => { const [x, , z] = path[j].at(w); return room.stands(x, z); };
  assert.equal(on(1, 0), 0, 'the path'); assert.equal(on(1, 1.9), 1); assert.equal(on(1, -1.9), 1); assert.equal(on(1, 1.7), .8, 'the rows at its edge'); assert.equal(room.stands(-70, -46), 1); assert.equal(room.stands(-70, -48), 0); assert.equal(room.stands(-40, 30), 0, 'it is cut before the stream');
  assert.equal(room.world.surface(null, -70, -40), 'straw'); assert.ok(room.world.surface(null, ...[0, 2].map(k => path[1].at(0)[k])) !== 'straw');
  let said = []; const g = { sound: (n, o) => said.push(n), online: { all: new Map([['a', { id: 'a', on: true, s: { x: -70, y: 1, z: 40, doing: null } }]]) }, hero: {} }, { walkers } = await import('../src/game/walkers.js'), w = walkers(g), list = w.crowd({ x: 1, y: 2, z: 3 }); assert.deepEqual(list.map(o => [o.x, o.z]), [[1, 3], [-70, 40]]); w.brushed({ first: true, speed: 5 }); assert.deepEqual(said, ['brush']);
});

test('the crown in the pool is made of small drops and leaves a metre clear round a moving lens', async () => {
  const { spray } = await import('../src/courses/k25/wheel/water.js'), { createEye } = await import('../src/engine/sieve.js');
  const scene = new THREE.Scene(), water = spray({ scene, ride: { buckets: [] } }), eye = createEye(), p = scene.children[0].geometry.attributes.position;
  eye.whole = true; water.splash({ x: 85, y: 1, z: 0 }); water.update(.25);
  const a = new THREE.Vector3(), b = new THREE.Vector3();
  function drops() {
    water.look(eye); let n = 0;
    for (let i = 0; i < p.count; i += 3) {
      a.fromBufferAttribute(p, i); if (a.x < 83 || a.y < 2) continue;
      for (let j = 0; j < 3; j++) { b.fromBufferAttribute(p, i + j); assert.ok(a.distanceTo(b) < .3); assert.ok(b.distanceTo(eye) >= 1); }
      n++;
    }
    return n;
  }
  const all = drops(); assert.ok(all > 40); eye.x = 85; eye.y = 3; assert.ok(drops() < all);
});
