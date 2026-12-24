/* The pigeon's body without a browser: random play, and the moves of src/game/hero.js.
   Kept apart from yard.test.js so the two run at the same time. */
import test from 'node:test';
import assert from 'node:assert/strict';
import { PIGEON_SCALE, POSES } from '../src/config.js';
import '../src/game/save.js';   /* the scarf asks it, and it wants no half a document (see the real pigeon) */
import { createHero } from '../src/game/hero.js';
import { burden, sway } from '../src/player/load.js';
import { RUN, act, drive, fly, freeze, motor, push, put, quit } from '../src/player/motor.js';
import { ACTS, MOVES, figure } from '../src/player/moves.js';
import { box } from '../src/engine/physics.js';
import { NORTH, SOUTH, SPAWN, WEST, world } from '../src/world/layout.js';

const DT = 1 / 60, STILL = { x: 0, z: 0 }, AHEAD = { x: 0, z: 1 }, flat = { solids: [] };
const DIRS = Array.from({ length: 12 }, (_, i) => [Math.sin(i / 12 * Math.PI * 2), Math.cos(i / 12 * Math.PI * 2)]);
const dice = seed => () => (seed = seed * 16807 % 2147483647) / 2147483647;
function go(from, dx, dz, seconds) {
  const m = motor(from.x, from.z);
  Object.assign(m.body, { x: from.x, y: from.y, z: from.z });
  for (let t = 0; t < seconds; t += DT) drive(m, world, { x: dx, z: dz }, DT);
  return m.body;
}
/** Drives for a while. each(t) may return what the player wants. Returns the events, with their moment. */
function run(m, secs, each, dt = DT, where = flat) {
  const events = [];
  for (let t = 0; t < secs - 1e-9; t += dt) {
    drive(m, where, each?.(t) ?? STILL, dt);
    for (const e of m.events.splice(0)) events.push({ ...e, t });
  }
  return events;
}
/** What a promise has given by now, without waiting for one that nobody will ever keep. */
const OPEN = 'still open', kept = promise => Promise.race([promise, new Promise(later => setImmediate(later, OPEN))]);
/** Every number of a pose, to see that none is missing or broken. */
const numbers = q => Object.values(q).flat().flatMap(v => typeof v === 'object' ? Object.values(v) : v);
const inside = b => b.x > WEST - 1 && b.x < 21 && b.z > NORTH - 1 && b.z < SOUTH && b.y > -.01;

test('forty clumsy players for a minute each never get stuck or thrown', () => {
  const rnd = dice(7);
  for (let n = 0; n < 40; n++) {
    const m = motor(SPAWN.x, SPAWN.z);
    let dir = [0, 1], dt = [1 / 144, 1 / 60, 1 / 30, 1 / 15][n % 4];
    for (let t = 0, next = 0; t < 60; t += dt) {
      if (t > next) { const a = rnd() * 7, on = rnd() > .1; dir = on ? [Math.sin(a), Math.cos(a)] : [0, 0]; next = t + .2 + rnd() * 1.6; }
      const x = m.body.x, z = m.body.z;
      drive(m, world, { x: dir[0], z: dir[1], jump: rnd() < dt * 1.2 }, dt);
      const hop = Math.hypot(m.body.x - x, m.body.z - z);
      assert.ok(hop < 6 * dt + .36, `thrown ${hop.toFixed(2)} m at ${x.toFixed(1)}, ${z.toFixed(1)}`);
      assert.ok(inside(m.body), 'outside');
    }
    const best = Math.max(...DIRS.map(([dx, dz]) => { const b = go(m.body, dx, dz, .6); return Math.hypot(b.x - m.body.x, b.z - m.body.z); }));
    assert.ok(best > .5, `stuck at ${m.body.x.toFixed(2)}, ${m.body.z.toFixed(2)}`);
  }
});

test('knocked about, pushed, frozen and made to act at random, it stays in the yard and always gets its legs back', () => {
  const rnd = dice(23), names = Object.keys(MOVES);
  for (let n = 0; n < 12; n++) {
    const m = motor(SPAWN.x, SPAWN.z), dt = [1 / 144, 1 / 60, 1 / 30, 1 / 15][n % 4];
    let dir = [0, 1], open = 0, shut = 0;
    for (let t = 0, next = 0; t < 30; t += dt) {
      if (t > next) {
        const a = rnd() * 7, what = rnd();
        dir = rnd() > .1 ? [Math.sin(a), Math.cos(a)] : [0, 0]; next = t + .2 + rnd() * 1.6;
        if (what < .3) { open++; act(m, names[Math.floor(rnd() * names.length)], { secs: rnd() < .5 ? undefined : rnd() * 2, end: () => shut++ }); }
        else if (what < .45) push(m, (rnd() - .5) * 12, rnd() * 7, (rnd() - .5) * 12);
        else if (what < .55) freeze(m, [true, 'calm'][Math.floor(rnd() * 2)]);
        else if (what < .7) freeze(m, false);
        m.rate = what > .9 ? .4 + rnd() * 1.2 : 1;
      }
      drive(m, world, { x: dir[0], z: dir[1], jump: rnd() < dt * 1.2 }, dt);
      assert.ok(inside(m.body), `outside at ${m.body.x.toFixed(1)}, ${m.body.z.toFixed(1)}`);
      if (m.fresh) { m.fresh = false; assert.ok(numbers(figure(m)).every(Number.isFinite), `a broken pose in ${m.doing?.name ?? m.act}`); }
    }
    /* Left alone, whatever it was doing ends, and it walks again. */
    freeze(m, false); act(m, null); m.rate = 1;
    run(m, 4, null, dt, world);
    assert.equal(m.doing, null);
    assert.equal(shut, open, 'every move that began was told that it ended');
    const best = Math.max(...DIRS.map(([dx, dz]) => { const b = go(m.body, dx, dz, .6); return Math.hypot(b.x - m.body.x, b.z - m.body.z); }));
    assert.ok(best > .5, `stuck at ${m.body.x.toFixed(2)}, ${m.body.z.toFixed(2)}`);
  }
});

test('at any speed the foot on the ground stands still on it, and the steps keep time', () => {
  for (const rate of [.3, .5, .75, 1, 1.3]) {
    const m = motor(0, 0);
    m.rate = rate;
    run(m, 1, () => AHEAD);
    const before = m.stride, steps = run(m, 2, () => AHEAD).filter(e => e.type === 'step'), cycles = (m.stride - before) / 2;
    assert.ok(Math.abs(m.speed - RUN * rate) < .01, `${m.speed} m/s at ${rate}`);
    /* A foot lands an eighth into its cycle. How fast does it move over the ground just then? */
    for (const [foot, u] of [[0, .125], [1, .625]]) {
      const z = v => ACTS.run.pose(v, m).feet[foot].z * PIGEON_SCALE, slide = m.speed + (z(u + .01) - z(u - .01)) / .02 * cycles;
      assert.ok(Math.abs(slide) < .06 * m.speed, `at ${rate} the foot slides ${slide.toFixed(2)} m/s`);
    }
    assert.ok(Math.abs(steps.length - cycles * 4) <= 1, `${steps.length} steps in ${cycles * 2} cycles`);
    assert.ok(steps.every((s, i) => !i || s.foot !== steps[i - 1].foot), 'left and right take turns');
  }
  /* At the usual speed nothing has changed: a step on poses 1 and 5 of 8. */
  const m = motor(0, 0), poses = [];
  for (let t = 0; t < 2; t += DT) { drive(m, flat, AHEAD, DT); if (m.events.some(e => e.type === 'step')) poses.push(m.pose % 8); m.events.length = 0; }
  assert.deepEqual([...new Set(poses)].sort(), [1, 5]);
});

test('every move has its moment, comes to an end and gives the legs back', () => {
  const took = {};
  for (const name of Object.keys(MOVES)) {
    const m = motor(0, 0);
    let hit = null, end = null, t = 0;
    act(m, name, { hit: () => { hit ??= t; }, end: whole => { end = whole; } });
    const events = [];
    for (; t < 6 && end === null; t += DT) {
      /* Nobody gets up from the floor or from a chair by itself: after two seconds the player has had enough. */
      drive(m, flat, ['sit', 'seat', 'sat'].includes(name) && t > 2 ? AHEAD : STILL, DT);
      events.push(...m.events.splice(0).map(e => e.type));
      if (m.fresh) { m.fresh = false; assert.ok(numbers(figure(m)).every(Number.isFinite), `a broken pose in ${name}`); }
    }
    assert.equal(end, true, `${name} never ended`);
    took[name] = { t, hit, events, far: m.body.z };
    run(m, 1, () => AHEAD);
    assert.ok(m.speed > RUN * .99 && m.act === 'run', `after ${name} it does not run`);
  }
  assert.ok(Math.abs(took.peck.hit - 2 / POSES) < .02 && took.peck.t < .4, 'a peck hits on its third pose and is over in .4 s');
  assert.ok(took.throw.hit > took.peck.hit && took.throw.t < .55);
  assert.deepEqual(took.cheer.events, ['cheer', 'land']);
  assert.ok(took.sit.t > 2 && took.sit.t < 2.6, 'it sits until the stick is pushed, and then gets up');
  assert.ok(took.sad.t > 1.3 && took.sad.t < 1.8);
  for (const name of ['peck', 'throw', 'cheer', 'sad', 'sit']) assert.equal(took[name].far, 0, `${name} moved it`);
  /* A knock that nobody aimed throws it backwards about a metre, and it is on its feet again within a second and a half. */
  assert.ok(took.hurt.far < -.7 && took.hurt.far > -1.5, `knocked ${took.hurt.far.toFixed(2)} m`);
  assert.ok(took.hurt.t < 1.5 && took.hurt.events[0] === 'knock' && took.hurt.events.includes('land'));
});

test('a peck goes as far as there is room: a button on a wall is pressed, not run through', () => {
  const strike = wall => {
    const m = motor(0, 0), where = { solids: wall === null ? [] : [box(-2, 2, wall, wall + .3, 0, 2.4)] };
    act(m, 'peck');
    const hit = run(m, 3 / POSES, null, DT, where).find(e => e.type === 'peck');
    return { far: hit.z, shift: figure(m).shift, lean: figure(m).lean };
  };
  const free = strike(null), near = strike(1), close = strike(.36);
  assert.ok(Math.abs(free.far - 1.2) < 1e-9, 'with nothing in the way the beak lands 1.2 m ahead');
  assert.ok(Math.abs(near.far - 1.04) < 1e-9 && near.shift < free.shift - .15 && near.lean === free.lean, 'near a wall the hips go back and the beak just presses into it');
  assert.ok(close.far < .6 && close.lean < free.lean - 10, 'right against it the lunge is a short one');
});

test('a peck and a throw do not stop the legs, the other moves do', () => {
  for (const name of Object.keys(MOVES)) {
    const m = motor(0, 0);
    run(m, .5, () => AHEAD);
    const z = m.body.z;
    act(m, name, { secs: name === 'sit' ? .2 : undefined });
    const steps = run(m, .35, () => AHEAD).filter(e => e.type === 'step').length, far = m.body.z - z;
    if (MOVES[name].still) assert.ok(far < .3 && !steps, `${name} lets it run on`);
    else assert.ok(far > RUN * .34 && steps > 0, `${name} stops it`);
  }
});

test('sad and sit can be ended by the player, but only with a new push of the stick', () => {
  const held = motor(0, 0), again = motor(0, 0);
  run(held, .3, () => AHEAD); run(again, .3, () => AHEAD);
  act(held, 'sad'); act(again, 'sad');
  run(held, .8, () => AHEAD);
  run(again, .8, t => t > .5 && t < .6 ? STILL : AHEAD);
  assert.equal(held.doing?.name, 'sad', 'a stick that was never let go does not cut it short');
  assert.equal(again.doing?.part, 2, 'let go and pushed again, it straightens up');
  const told = motor(0, 0);
  act(told, 'sit', { secs: 1 });
  run(told, .9, t => t > .3 ? AHEAD : STILL);
  assert.equal(told.doing?.name, 'sit', 'a move with a length of its own is not the player\'s to end');
  const jumper = motor(0, 0);
  act(jumper, 'sit');
  run(jumper, 1.2, t => ({ x: 0, z: 0, jump: t > .5 && t < .52 }));
  assert.equal(jumper.doing, null);
  assert.equal(jumper.body.y, 0, 'the jump that ended it was not jumped');
});

test('a new move cuts the old one short, and null lets it finish', () => {
  const m = motor(0, 0), ends = [];
  act(m, 'sad', { end: w => ends.push(['sad', w]) });
  run(m, .3);
  act(m, 'cheer', { end: w => ends.push(['cheer', w]) });
  run(m, 1);
  assert.deepEqual(ends, [['sad', false], ['cheer', true]]);
  act(m, 'sit', { end: w => ends.push(['sit', w]) });
  run(m, 1);
  act(m, null);
  run(m, .5);
  assert.deepEqual(ends[2], ['sit', true]);
  assert.throws(() => act(m, 'moonwalk'), /cannot moonwalk/);
  /* Given up, as when the player leaves the place: the flight and the move both hear of it, once. */
  act(m, 'sad', { secs: 2, end: w => ends.push(['sad', w]) });
  fly(m, { x: 1, y: 0, z: 1 }, 2, { done: w => ends.push(['fly', w]) });
  run(m, .2); quit(m); quit(m);
  assert.deepEqual(ends.slice(3), [['fly', false], ['sad', false]]);
  assert.deepEqual([m.doing, m.flight], [null, null]);
});

test('a move keeps its own time when the legs begin something else', () => {
  /* Thrown into the air the legs join the jump a quarter of a second in. The knock must not skip its first poses for that. */
  const m = motor(0, 0);
  act(m, 'hurt');
  const events = run(m, 1.5 / POSES);
  assert.deepEqual([m.act, m.doing.part, m.doing.pose], ['jump', 0, 1]);
  assert.deepEqual(events.map(e => e.type), ['knock', 'flap', 'flap']);
  /* The same for a peck on the way off a ledge. */
  const ledge = { solids: [box(-1, 1, -1, .3, 0, 1)] }, p = motor(0, 0);
  put(p, 0, 0, 0, 1);
  run(p, .1, () => AHEAD, DT, ledge);
  act(p, 'peck');
  let poses = 0;
  for (let t = 0; t < .2; t += DT) { const was = p.doing?.pose; drive(p, ledge, AHEAD, DT); if (p.doing && p.doing.pose !== was) { poses++; assert.ok(p.doing.pose - was === 1, 'a pose was skipped'); } }
  assert.ok(!p.body.grounded && poses >= 2);
});

test('pushed, it goes where it was sent and then listens to the player again', () => {
  const m = motor(0, 0);
  push(m, 3, 4, 0);
  const events = run(m, .1, () => ({ x: -1, z: 0 }));
  assert.ok(!m.body.grounded && m.body.vx > 2, 'the legs cannot stop it in the air');
  let far = 0;
  events.push(...run(m, 1.4, () => { far = Math.max(far, m.body.x); return { x: -1, z: 0 }; }));
  assert.ok(events.some(e => e.type === 'land'));
  assert.ok(far > .8, `it flew only ${far.toFixed(2)} m`);
  assert.ok(m.body.vx < -RUN * .99, 'and a second later it runs the other way');
  /* Along the ground it staggers, flapping, before the feet grip. */
  const n = motor(0, 0);
  push(n, 0, 0, -4);
  run(n, .1);
  assert.equal(n.act, 'reel');
  run(n, 1);
  assert.ok(n.act === 'idle' && n.speed === 0 && n.body.z < -.5);
});

test('through the air: it gets there on time, through anything, and falls or stands afterwards', () => {
  for (const dt of [1 / 144, 1 / 60, 1 / 15]) {
    const m = motor(0, 0, 0, 2), where = { solids: [box(1, 2, -1, 1, 0, 9), box(3, 5, -1, 1, 0, 3)], floor: -30 }, ends = [];
    assert.equal(m.body.y, 2, 'it began up there');
    fly(m, { x: 4, y: 3, z: 0 }, .6, { done: whole => ends.push(whole) });
    let top = 0;
    const events = run(m, .7, () => { top = Math.max(top, m.body.y); return { x: -1, z: 0, jump: true }; }, dt, where);
    assert.deepEqual(ends, [true]);
    assert.ok(top > 3.3, 'in an arc'); assert.ok(events.some(e => e.type === 'flap'));
    assert.ok(Math.abs(m.body.y - 3) < .7 && Math.abs(m.body.x - 4) < .6, 'the stick did nothing on the way');
    fly(m, { x: 4, y: -5, z: 6 }, 1.2, { arc: 0, pose: 'drift', done: whole => ends.push(whole) });
    run(m, .5, null, dt, where); assert.equal(m.act, 'drift'); assert.equal(m.flight !== null, true);
    for (const v of numbers(figure(m))) assert.ok(Number.isFinite(v));
    put(m, 4, 0, 0, 3); assert.deepEqual(ends, [true, false], 'put somewhere else, it never arrived');
    run(m, .3, null, dt, where); assert.ok(m.body.grounded && m.body.y === 3);
  }
});

test('where it must not jump it does not, and can again', () => {
  const m = motor(0, 0); m.jumps = false;
  assert.ok(!run(m, .5, () => ({ x: 0, z: 0, jump: true })).some(e => e.type === 'jump'));
  m.jumps = true;
  assert.ok(run(m, .5, () => ({ x: 0, z: 0, jump: true })).some(e => e.type === 'jump'));
});

test('frozen, nothing the player does moves it, and it shows that it tries', () => {
  const m = motor(0, 0);
  freeze(m, true);
  const events = run(m, 2, t => ({ x: 1, z: 0, jump: t > .5 && t < .52 }));
  assert.deepEqual([m.body.x, m.body.z, m.body.y, m.act], [0, 0, 0, 'frozen']);
  const strains = events.filter(e => e.type === 'strain');
  assert.ok(strains.length >= 3 && strains.length <= 5, `${strains.length} strains in two seconds`);
  assert.ok(Math.abs(m.pullX) === 1 && Math.abs(m.pullZ) < 1e-9, 'it pulls the way the stick points');
  /* A push still moves it, and so does a place that puts it somewhere. */
  push(m, 0, 0, 3); run(m, 1, () => AHEAD);
  assert.ok(m.body.z > .3 && m.body.z < 2);
  put(m, 5, 5, 1);
  assert.deepEqual([m.body.x, m.body.z, m.yaw], [5, 5, 1]);
  freeze(m, false);
  run(m, .1);
  assert.equal(m.act, 'thaw');
  run(m, .5, () => AHEAD);
  assert.equal(m.act, 'run');
  /* Calm: it stays put as well, but looks as it always does. */
  const calm = motor(0, 0);
  freeze(calm, 'calm');
  const quiet = run(calm, 1, () => AHEAD);
  assert.deepEqual([calm.body.z, calm.act, quiet.length], [0, 'idle', 0]);
});

test('what it carries stays behind when it starts, goes on when it stops, and lands after it', () => {
  const desk = burden(1.2, .75, .55), letter = burden(.34, .03, .24), plates = burden(.3, .36, .3);
  assert.ok(desk.weight > .9 && desk.hold && letter.weight < .3 && !letter.hold && plates.hold && plates.weight < desk.weight);
  assert.ok(desk.flare < plates.flare, 'the wings open wider for a wider thing');
  assert.deepEqual([burden(1, 1, 1, { weight: .2 }).hold, burden(.1, .1, .1, { hold: true }).hold], [false, true]);
  for (const dt of [1 / 144, 1 / 60, 1 / 20, 1 / 8]) {
    const m = motor(0, 0), l = burden(1.2, .75, .55), seen = { back: 0, on: 0, deep: 0 };
    let since = 0, phase = 'back';
    const carry = (secs, want, jump) => { for (let t = 0; t < secs; t += dt) {
      drive(m, flat, { ...want, jump: jump && t === 0 }, dt); since += dt;
      if (!m.fresh) continue;
      m.fresh = false; sway(l, m, since); since = 0;
      assert.ok(Math.hypot(l.x, l.y, l.z) < .4 && l.press <= .14, `it flew off its head at ${Math.round(1 / dt)} frames a second`);
      if (phase === 'back') seen.back = Math.min(seen.back, l.z); else if (phase === 'on') seen.on = Math.max(seen.on, l.z); else seen.deep = Math.max(seen.deep, l.press);
    } };
    carry(1, STILL);
    assert.ok(Math.hypot(l.x, l.y, l.z) < .01, 'at rest it sits still');
    carry(1.5, AHEAD); phase = 'on'; carry(1, STILL); phase = 'deep'; carry(1.5, STILL, true);
    assert.ok(seen.back < -.025 && seen.back > -.12, `${(seen.back * 100).toFixed(1)} cm behind at ${Math.round(1 / dt)} fps`);
    assert.ok(seen.on > .025 && seen.on < .12, `${(seen.on * 100).toFixed(1)} cm ahead at ${Math.round(1 / dt)} fps`);
    assert.ok(seen.deep > .02, 'after a jump it comes down on the neck');
    assert.ok(Math.hypot(l.x, l.y, l.z) < .01, 'and settles');
  }
});

test('under a load the neck gives and both wings go up to it', () => {
  const m = motor(0, 0), bare = figure(m), l = burden(1.2, .75, .55);
  l.press = .1;
  const laden = figure(m, l);
  assert.ok(laden.hips < bare.hips && laden.reach < bare.reach - .1 && laden.flare.every(f => f === l.flare));
  const light = figure(m, burden(.34, .03, .24));
  assert.ok(light.flare.every(f => f < 60), 'a letter needs no holding');
  act(m, 'peck'); run(m, 3 / POSES);
  assert.deepEqual(figure(m, l).flare, [l.flare, l.flare], 'and they stay on it while it pecks');
});

test('the hero that places see: promises are kept at the right moment', async () => {
  let m = motor(0, 0);
  const calls = [], thing = { name: 'desk' };
  const avatar = {
    carrying: null, load: null,
    carry(o, opts) { const old = this.carrying; this.carrying = o; this.load = o && { weight: opts?.weight ?? .5 }; calls.push(['carry', o]); return old; },
    launch(m, to, done) { calls.push(['launch', to]); const o = this.carrying; this.carrying = this.load = null; done(o); },
    follow() {}
  };
  const h = createHero({ motor: () => m, avatar }), log = [], note = name => v => log.push([name, v]);
  const tick = async secs => { run(m, secs); await null; await null; };

  h.act('peck').then(note('peck'));
  await tick(.1); assert.deepEqual(log, []);
  await tick(.05); assert.deepEqual(log, [['peck', true]], 'kept when the beak hits, not when the move is over');
  assert.equal(h.doing, 'peck');
  await tick(.4); assert.equal(h.doing, null);

  h.act('sad', 5).then(note('sad')); h.act('cheer').then(note('cheer'));
  await tick(1);
  assert.deepEqual(log.slice(1), [['sad', false], ['cheer', true]]);

  assert.equal(await Promise.race([h.throw(), tick(1).then(() => 'late')]), null, 'nothing to throw');
  assert.equal(h.carry(thing, { weight: .7 }), null);
  assert.equal(h.carrying, thing);
  assert.deepEqual(m.events.splice(0).map(e => [e.type, e.weight]), [['carry', .7]]);
  const flown = h.throw({ x: 3, y: 0, z: 1 });
  await tick(.6);
  assert.equal(await flown, thing);
  assert.deepEqual(calls.at(-1), ['launch', { x: 3, y: 0, z: 1 }]);
  assert.equal(h.carrying, null);
  h.carry(thing); m.events.length = 0;
  assert.equal(h.carry(null), thing);
  assert.deepEqual(m.events.map(e => e.type), ['drop']);

  /* Thrown is thrown: asked twice it flies once, and the second one hears at once that there was nothing left to throw. */
  h.carry(thing);
  const first = h.throw({ x: 1, y: 0, z: 1 });
  assert.equal(h.carrying, null, 'from the moment it is thrown it is not carried');
  await tick(.11);
  const pose = m.doing.pose, launches = calls.filter(c => c[0] === 'launch').length;
  assert.equal(await kept(h.throw({ x: 9, y: 0, z: 9 })), null);
  assert.deepEqual([m.doing.name, m.doing.pose, await kept(first)], ['throw', pose, OPEN], 'and the move goes on as it was');
  await tick(.5);
  assert.equal(await kept(first), thing);
  assert.deepEqual(calls.at(-1), ['launch', { x: 1, y: 0, z: 1 }]);
  assert.equal(calls.filter(c => c[0] === 'launch').length, launches + 1);
  /* Another move, or another thing for its head, before it has let go: it goes at once. */
  h.carry(thing); m.events.length = 0;
  const cut = h.throw();
  h.act('cheer');
  assert.equal(await kept(cut), thing);
  assert.deepEqual(m.events.map(e => e.type), ['throw'], 'and is heard, as if the move had come to its moment');
  h.carry(thing);
  const swapped = h.throw(), other = { name: 'letter' };
  assert.equal(h.carry(other), null, 'what is being thrown is nobody\'s to take');
  assert.equal(await kept(swapped), thing);
  assert.equal(h.carrying, other);
  await tick(.6);
  assert.equal(h.carrying, other, 'and the throw that was cut does not take the new one with it');
  h.carry(null); m.events.length = 0;

  h.speed = .5; h.freeze(); h.place(4, -2, 1.5);
  assert.deepEqual([h.x, h.z, h.yaw, h.speed, h.frozen, h.grounded], [4, -2, 1.5, .5, true, true]);
  h.speed = -3; assert.equal(h.speed, 0);
  h.freeze(false); h.speed = 1; h.face(4, 8);
  await tick(.6);
  assert.ok(Math.abs(h.yaw) < .02, 'it has turned to look south');
  h.push(0, 5, 0); await tick(.1);
  assert.ok(h.y > .2 && !h.grounded);
  /* In the next place the motor is a new one: nothing of the old place holds it. */
  h.freeze(); h.act('sit');
  m = motor(1, 1);
  assert.deepEqual([h.x, h.frozen, h.doing, h.speed], [1, false, null, 1]);
});

/* The real pigeon needs a canvas to be painted on. A blank one will do: nobody looks. */
test('the real pigeon: a batch stays on its head, a thing is thrown once, and nobody is left waiting when the player leaves', async () => {
  const blank = () => { const c = { width: 1, height: 1 }, g = new Proxy({}, { get: (o, k) => k === 'getImageData' ? (x, y, w, h) => ({ data: new Uint8ClampedArray(w * h * 4) }) : k === 'canvas' ? c : (() => g), set: () => true }); c.getContext = () => g; return c; };
  globalThis.document ??= { createElement: blank };
  const THREE = await import('three'), { avatar } = await import('../src/player/avatar.js');
  const { batch, flat: paint } = await import('../src/engine/batch.js'), { block } = await import('../src/engine/shapes.js');
  const pigeon = avatar(), demo = new THREE.Scene(), yard = new THREE.Scene(), HEAP = { x: -3.6, y: .3, z: -4.2 };
  let m = null;
  const h = createHero({ motor: () => m, avatar: pigeon });
  /* What main.js does: a new motor behind every door, and a picture after every step. */
  const enter = (scene, x, z) => { pigeon.enter(scene); m = motor(x, z); };
  const tick = async (secs, want = STILL) => { for (let t = 0; t < secs - 1e-9; t += DT) { drive(m, flat, want, DT); m.events.length = 0; pigeon.show(m, DT); } await null; await null; };
  const at = o => { o.updateWorldMatrix(true, false); return [...o.matrixWorld.elements.slice(12, 15)]; };
  const off = (o, x, y, z) => { const p = at(o); return Math.hypot(p[0] - x, p[1] - y, p[2] - z); };
  /* Whose it is, in a word: a test that fails must not try to print a whole scene. */
  const on = o => o.parent === demo ? 'demo' : o.parent === yard ? 'yard' : o.parent?.parent === pigeon.root ? 'head' : o.parent?.parent === demo ? 'air' : 'nowhere';
  const got = v => v === crate ? 'the crate' : v;

  /* A batch stands for ever where it was built, unless it is told to follow its position. */
  enter(demo, -5, 2.6);
  const crate = batch().add(block(-.3, .3, 0, .7, -.3, .3, { size: 0 }), paint(), { line: true }).build();
  demo.add(crate); crate.position.set(-6, 0, 3.5); crate.updateMatrix();
  assert.equal(got(h.carry(crate)), null);
  await tick(.6, AHEAD);
  let p = at(crate);
  assert.ok(Math.hypot(p[0] - h.x, p[2] - h.z) < .5 && p[1] > 1.3 && p[1] < 2, `the crate is at ${p.map(v => v.toFixed(1))}, the pigeon at ${h.x.toFixed(1)}, ${h.z.toFixed(1)}`);

  /* The heap of the test bench: whoever presses twice has still thrown one box. */
  let boxes = 0;
  const heap = async () => { if (!h.carrying) return; await h.throw(HEAP); boxes++; };
  heap(); await tick(.11); heap(); await tick(.05); heap();
  assert.deepEqual([on(crate), got(h.carrying)], ['head', null], 'it is still on the head, but not to be thrown again');
  await tick(1.5);
  assert.equal(boxes, 1);
  assert.ok(on(crate) === 'demo' && off(crate, HEAP.x, HEAP.y, HEAP.z) < 1e-6, `it landed at ${at(crate)}, ${on(crate)}`);
  crate.position.set(-6, 0, 3.5);
  assert.ok(off(crate, -6, 0, 3.5) < 1e-6, 'and the place can put it back where it was');

  /* Out of the door before it has let go, and again while the thing is in the air: it lands at once, in the room it was thrown in. */
  for (const secs of [.05, .4]) {
    enter(demo, -5, 2.6); await tick(.1);
    h.carry(crate);
    const thrown = h.throw(HEAP);
    await tick(secs);
    enter(yard, 0, 0);
    assert.equal(got(await kept(thrown)), 'the crate', `left ${secs} s after the throw`);
    assert.ok(on(crate) === 'demo' && off(crate, HEAP.x, HEAP.y, HEAP.z) < 1e-6 && h.carrying === null, `it is at ${at(crate)}, ${on(crate)}`);
  }

  /* A flight and a move that the door cut short say so. One that began before the first picture of the place, too. */
  enter(demo, 0, 0); await tick(.1);
  const flown = h.fly({ x: -3, y: 0, z: 3 }, 2), sad = h.act('sad', 2);
  await tick(.3);
  assert.deepEqual([await kept(flown), await kept(sad)], [OPEN, OPEN]);
  enter(yard, 0, 0);
  assert.deepEqual([await kept(flown), await kept(sad)], [false, false]);
  const early = h.fly({ x: 2, y: 0, z: 2 }, 2);
  enter(demo, 0, 0);
  assert.equal(await kept(early), false);
  assert.deepEqual([h.x, h.z, h.doing], [0, 0, null], 'and nothing of it came along');
  /* And a motor that was changed without a door is given up at the next picture. */
  const sat = h.act('sit', 5);
  await tick(.2); m = motor(0, 0); await tick(.1);
  assert.equal(await kept(sat), false);
  const there = h.fly({ x: 1, y: 0, z: 1 }, .3);
  await tick(.5);
  assert.equal(await kept(there), true, 'in the new place it flies as always');

  /* Caught out of the air, the thing is on the head and the one who threw it has it too. */
  h.carry(crate);
  const caught = h.throw({ x: 4, y: 0, z: 4 });
  await tick(.4);
  assert.equal(on(crate), 'air');
  h.carry(crate);
  assert.equal(got(await kept(caught)), 'the crate');
  await tick(1.2);
  assert.ok(h.carrying === crate && on(crate) === 'head' && off(crate, h.x, at(crate)[1], h.z) < .5, `and it stays on the head, not ${on(crate)}`);
  /* Taken out of the air by the place itself, it stays where the place puts it, and the one who threw it hears all the same. */
  const taken = h.throw({ x: 4, y: 0, z: 4 });
  await tick(.4);
  yard.add(crate); crate.position.set(1, 0, 1);
  await tick(1);
  assert.deepEqual([got(await kept(taken)), on(crate), off(crate, 1, 0, 1) < 1e-6], ['the crate', 'yard', true]);
  /* Taken off the head without a word, it is not carried, and a throw has nothing to throw. */
  h.carry(crate);
  demo.add(crate);
  assert.equal(got(h.carrying), null);
  const empty = h.throw();
  await tick(1);
  assert.deepEqual([got(await kept(empty)), on(crate)], [null, 'demo']);
  /* The same in the moment before it lets go, even with no picture in between: it throws nothing, and the place keeps what it took. */
  h.carry(crate);
  const late = h.throw(HEAP);
  await tick(.05);
  yard.add(crate); crate.position.set(1, 0, 1);
  h.act('cheer');
  await tick(1);
  assert.deepEqual([got(await kept(late)), on(crate), off(crate, 1, 0, 1) < 1e-6], [null, 'yard', true]);
});
