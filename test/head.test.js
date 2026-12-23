/* What one does inside a head: src/courses/k25/head/. A robot with a stick and two buttons plays both heads from the first second to the last,
   in a room without a picture. */
import assert from 'node:assert/strict';
import test from 'node:test';
import { DOORS } from '../src/courses/k25/doors/data.js';
import { machine, text } from '../src/courses/k25/doors/mind.js';
import { HEADS, SIGNS, VERBS } from '../src/courses/k25/head/lines.js';
import { FEET, R, aim, aside, comes, createClock, customer, keepIn, mouth, plan, point, ride, rim, stand, steps } from '../src/courses/k25/head/play.js';

const apart = (a, b) => Math.abs(((a - b) % 360 + 540) % 360 - 180);
const inside = [DOORS.voula, DOORS.neos];

/* ---------- Where things stand ---------- */
test('on every disc of every door the mouths of the bridges are far enough from each other to choose', () => {
  for (const door of inside) {
    const P = plan(door);
    for (const d of P.discs) {
      const outs = P.discs.map(to => ({ to: to.id, deg: P.path(d.id, 'a', to.id).out }));
      for (const x of outs) for (const y of outs) if (x !== y) assert.ok(apart(x.deg, y.deg) >= 24, `${door.id} ${d.id}: ${x.to} and ${y.to}, ${apart(x.deg, y.deg)}°`);
      const at = l => d.reels[l].deg;
      assert.ok(apart(at('a'), at('b')) >= 35, `${d.id}: the reels`);
      const a = aside(d); assert.ok(Math.hypot(a.x - d.x, a.z - d.z) > .8 && [d.hook, d.reels.a, d.reels.b].every(p => Math.hypot(p.x - a.x, p.z - a.z) > .85), `${d.id}: the thought stands in the way`);
      for (const l of 'ab') assert.ok(Math.hypot(d.reels[l].x - d.hook.x, d.reels[l].z - d.hook.z) > .5, `${d.id}: the hook and the reel ${l}`);
    }
  }
});
test('a bridge begins and ends on a kerb, and point() walks all of it', () => {
  for (const door of inside) {
    const P = plan(door);
    for (const from of P.discs) for (const to of P.discs) for (const l of 'ab') {
      const p = P.path(from.id, l, to.id), a = point(p, 0), b = point(p, p.length);
      assert.ok(Math.abs(Math.hypot(a.x - from.x, a.z - from.z) - R) < .01); assert.ok(Math.abs(Math.hypot(b.x - to.x, b.z - to.z) - R) < .01);
      assert.ok(Math.abs(Math.hypot(b.dx, b.dz) - 1) < 1e-9);
    }
  }
});
test('flying: the nearest direction, up to 60 degrees, and between two the one that blinks', () => {
  const P = plan(DOORS.neos), [s, e, w] = P.discs;
  assert.equal(aim(P, s, 0, -1).id, 'ready'); assert.equal(aim(P, s, 0, -1, ['hurt']).id, 'hurt');
  assert.equal(aim(P, s, -1, -1).id, 'hurt'); assert.equal(aim(P, s, 0, 1), null);
  assert.equal(aim(P, e, -1, 0).id, 'hurt'); assert.equal(aim(P, e, -.5, 1).id, 'quiet'); assert.equal(aim(P, w, 1, 0).id, 'ready');
});
test('nobody walks over a kerb, and leaning on it finds the bridge that begins there', () => {
  const P = plan(DOORS.voula), d = P.start, ways = [P.path('calm', 'a', 'calm'), P.path('calm', 'b', 'sulky')];
  const q = rim(d, ways[1].out, 5), b = { x: q.x, z: q.z, vx: 0, vz: 0 };
  assert.ok(keepIn(d, b)); assert.ok(Math.hypot(b.x - d.x, b.z - d.z) <= FEET + 1e-9);
  assert.equal(mouth(ways, d, b, b.x - d.x, b.z - d.z), ways[1]);
  assert.equal(mouth(ways, d, b, d.x - b.x, d.z - b.z), null, 'walking away from it');
});
test('a bridge is walked with any push that is not backwards', () => {
  const P = plan(DOORS.voula), on = { path: P.path('hurt', 'a', 'hurt'), s: 0, v: 0 };
  let n = 0, how = null; const p = {};
  while (!(how = ride(on, point(on.path, on.s, p).dx, p.dz, 1 / 60, 5.75)) && n++ < 600);
  assert.equal(how, 'there'); assert.ok(n < 90, `${n} frames`);
});
test('the clock keeps its promises in order, and none after cut()', async () => {
  const c = createClock(), seen = [];
  c.wait(.1, k => seen.push(k)).then(() => seen.push('a')); c.wait(5).then(() => seen.push('never'));
  c.tick(.05); c.tick(.06); await null; await null; c.cut(); c.tick(9); await null; await null;
  assert.deepEqual(seen, [.5, 1, 'a']);
});

/* ---------- Words ---------- */
test('what hangs from the mouth is short, and never says «Λάθος»', () => {
  const some = { mood: 'Προσβεβλημένος', letter: 'a', to: 'Ήσυχος', word: 'baab' };
  const walk = (x, at) => {
    if (typeof x === 'function') return walk(x(at.endsWith('other') ? 'Ήσυχος' : some, true), at);
    if (typeof x === 'string') { if (/\s/.test(x)) { assert.ok(x.split(/\s+/).length <= 16, `${at}: ${x}`); assert.ok(!/λάθος/i.test(x), at); } return; }
    for (const k in x ?? {}) walk(x[k], `${at}.${k}`);
  };
  for (const id in HEADS) { const { be, queue, ...rest } = HEADS[id]; walk(rest, id); }
  walk(SIGNS, 'SIGNS');
  assert.equal(VERBS.tie[1]({ stay: true, name: 'Έτοιμος' }), 'μένω Έτοιμος');
});
test('every customer of the empty head needs one more piece, and the last one makes it whole', () => {
  const door = DOORS.neos; let m = { ...machine(door), moves: [], finals: [] }; const right = machine(door), met = [];
  for (let i = 0; i < 20; i++) {
    const c = customer(door, m, []); if (!c) break;
    met.push(c.word);
    m = c.kind === 'hole' ? { ...m, moves: [...m.moves, right.moves.find(b => b[0] === c.at && b[1] === c.letter)] } : { ...m, finals: [...m.finals, c.at] };
  }
  assert.deepEqual(met, ['', 'a', 'b', 'b', 'aa', 'ab', 'ba', 'bb']); assert.equal(comes(door, m, 'baa').kind, null); assert.equal(steps(m, 'bab').length, 3);
});

/* ---------- A robot in a head ---------- */
const node = () => { const n = { style: {}, dataset: {}, children: [], classList: { toggle() {}, add() {}, remove() {} }, style_: 0, textContent: '',
  append(...x) { n.children.push(...x); }, appendChild(x) { n.children.push(x); return x; }, insertBefore(x) { n.children.push(x); return x; }, replaceChildren(...x) { n.children = x; },
  querySelectorAll: () => [], getContext: nothing, setAttribute() {}, addEventListener() {}, remove() {} }; n.style.setProperty = () => {}; return n; };
const nothing = () => new Proxy(function () {}, { get: (t, k) => k === 'then' ? undefined : k === Symbol.toPrimitive ? () => 0 : k === 'over' ? null : k === 'at' ? { x: 0, y: 1, z: -8 } : k === 'root' ? { position: { set() {} }, rotation: { set() {} }, scale: { setScalar() {} }, removeFromParent() {} } : nothing(), apply: () => nothing() });

let make;
async function head(id, shared = {}) {
  globalThis.matchMedia ??= () => ({ matches: false, addEventListener() {} });
  globalThis.document ??= { createElement: node, addEventListener() {}, documentElement: node(), querySelector: () => null };
  make ??= (await import('../src/courses/k25/head/index.js')).createPlace;
  const said = [], heard = [], won = [], went = [], labels = new Set();
  const body = { x: 0, y: 0, z: 0, vx: 0, vy: 0, vz: 0 }, m = { yaw: 0, body };
  const hero = { get x() { return body.x; }, get y() { return body.y; }, get z() { return body.z; }, get yaw() { return m.yaw; }, speed: 1, jumps: true, carrying: null,
    carry(o) { this.carrying = o; }, place(x, z, yaw = m.yaw, y = 0) { Object.assign(body, { x, y, z, vx: 0, vz: 0 }); m.yaw = yaw; }, push(x, y, z) { body.vx = x; body.vz = z; }, act() {}, freeze() {} };
  const game = {
    hero, motor: m, camera: { yaw: Math.PI }, input: { right: 0, ahead: 0, hands: 'keys' }, shared, mem: {}, time: 0,
    audio: { layer() {}, letter() {} }, sound: n => heard.push(n), keep() {}, shake() {}, flash() {}, panel() {}, frame() {}, jumpLabel() {}, lost(...a) { won.push(['lost', ...a]); }, stuck: () => null,
    won: (...a) => won.push(['won', ...a]), award: a => won.push(['award', a]), travel: async (...a) => { went.push(a); return true; },
    label(o) { const l = { text: o.text, set(t) { l.text = t; return l; }, look(k) { l.kind = k; return l; }, remove() { labels.delete(l); } }; l.kind = o.look; labels.add(l); if (o.look?.startsWith('speech')) said.push(o.text); return l; }
  };
  const place = make(game, { headRoom: nothing, giant: nothing, stanchion: nothing });
  place.start('k25/lodge', { door: id });
  const speed = 4.6;
  const tick = async (n = 1) => { for (let i = 0; i < n; i++) {
    const dt = 1 / 30, { right, ahead } = game.input, far = place.probe.me && !place.probe.carried, s = Math.sin(Math.PI), c = Math.cos(Math.PI);
    game.time += dt;
    if (!place.probe.me.air) { body.vx = (ahead * s - right * c) * speed * hero.speed; body.vz = (ahead * c + right * s) * speed * hero.speed; body.x += body.vx * dt; body.z += body.vz * dt; }
    if (Math.hypot(right, ahead) > .1 && far) m.yaw = Math.atan2(-right * c, ahead * c);
    place.update(dt, game.time);
    for (let k = 0; k < 12; k++) await null;
    await new Promise(setImmediate);
  } };
  const push = (x, z) => { const l = Math.hypot(x, z) || 1; game.input.right = x / l; game.input.ahead = -z / l; }, rest = () => { game.input.right = game.input.ahead = 0; };
  const until = async (f, secs = 30, why = '') => { for (let i = 0; i < secs * 30; i++) { if (f()) return; await tick(); } assert.fail(`${id}: ${why || f} did not come within ${secs} s. Said: ${said.slice(-3).join(' | ')}`); };
  const walk = async (x, z, near = .3) => { await until(() => { push(x - body.x, z - body.z); return Math.hypot(x - body.x, z - body.z) < near; }, 6, `walking to ${x.toFixed(1)}, ${z.toFixed(1)}`); rest(); await tick(); };
  const offered = () => place.spots.filter(s => (!s.when || s.when()) && Math.hypot((s.who ?? s).x - body.x, (s.who ?? s).z - body.z) < s.reach).sort((a, b) => Math.hypot((a.who ?? a).x - body.x, (a.who ?? a).z - body.z) - Math.hypot((b.who ?? b).x - body.x, (b.who ?? b).z - body.z))[0];
  const use = async kind => { const s = offered(); assert.ok(s?.id.startsWith(kind), `${id}: wanted ${kind}, was offered ${s?.id}`); s.do(); await tick(); return `${s.verb()} ${s.title()}`; };
  const P = () => place.probe.plan;
  const fly = async to => { const d = P().disc(to); if (stand(P(), body) === d) return; push(d.x - body.x, d.z - body.z); place.on.jump(); rest(); await tick(); await until(() => !place.probe.me.air, 5, `flying to ${to}`); assert.equal(stand(P(), body)?.id, to); };
  const tie = async (from, l, to) => { await fly(from); const r = P().disc(from).reels[l]; await walk(r.x, r.z, .42); await use(`reel-${from}-${l}`); await tick(17); await fly(to); await use(`tie-${to}`); };
  const key = async (q, kind = 'hook') => { await fly(q); const k = P().disc(q).hook; await walk(k.x, k.z, .42); await use(`${kind}-${q}`); };
  return { place, game, body, said, heard, won, went, labels, tick, until, walk, use, offered, fly, tie, key, push, rest, probe: place.probe, plan: P, landed: () => until(() => place.probe.me?.ready && !place.probe.me.air, 5, 'landing') };
}

/** Walks as the thought until the queue says otherwise. wrong: leans first on the bar that does not open. */
async function follow(g, { wrong = false } = {}) {
  await g.until(() => g.probe.task && !g.probe.task.done || !g.probe.carried, 30, 'a knock');
  if (!g.probe.carried) return false;
  const t = g.probe.task;
  const lean = async p => { const d = g.plan().disc(p.from), q = rim(d, p.out, FEET + .3); g.push(q.x - g.body.x, q.z - g.body.z); };
  if (wrong && !t.only) { const p = t.ways.find(w => w !== t.right); const n = g.heard.length; await g.until(() => { lean(p); return g.heard.slice(n).includes('bar-no'); }, 6, 'the bar that throws back'); }
  await g.until(() => { if (g.probe.me.on) { const p = point(g.probe.me.on.path, g.probe.me.on.s); g.push(p.dx, p.dz); } else lean(t.right); return t.done; }, 12, `crossing ${t.right.id}`);
  g.rest(); return true;
}

test('Voula: carried through her words, into the gap, and the bridge and the key put back', async () => {
  const shared = {}, g = await head('voula', shared);
  await g.landed();
  await g.until(() => g.offered()?.id === 'thought', 4, 'the thought to be offered');
  await g.use('thought');
  let n = 0;
  while (await follow(g, { wrong: n === 1 })) n++;
  assert.equal(n, 6, 'b, b b a, b a');
  await g.until(() => g.probe.wanted, 10, 'the reel that blinks'); await g.tick(60);
  assert.deepEqual(g.probe.m.finals, ['calm'], 'the key of the sulky disc has fallen'); assert.ok(shared.voula.been);
  await g.tie('sulky', 'a', 'calm');
  await g.until(() => g.probe.wanted?.key === 'sulky', 20, 'the missing key');
  await g.fly('sulky'); await g.use('key-sulky'); await g.key('sulky');
  await g.until(() => g.probe.over, 25, 'the end');
  assert.ok(g.said.includes(HEADS.voula.first)); await g.until(() => g.said.includes(HEADS.voula.whole), 12, 'her last line');
  assert.equal(shared.voula.whole, true);
  await g.fly('calm'); await g.walk(g.plan().tube.x, g.plan().tube.z, .4); g.place.on.jump(); await g.tick(5);
  assert.equal(g.went[0][0], 'k25/lodge'); g.place.stop(); assert.equal(g.labels.size, 0);
});

test('Voula: whoever knows ties the bridge at once and never lifts the thought', async () => {
  const g = await head('voula'); await g.landed(); await g.tie('sulky', 'a', 'calm');
  await g.until(() => g.probe.over, 20, 'the end'); assert.ok(!g.heard.includes('fall')); g.place.stop();
});

test('Voula: standing still before the gap, the lantern jumps by itself', async () => {
  const g = await head('voula'); await g.landed(); await g.use('thought');
  for (let i = 0; i < 5; i++) await follow(g);
  await g.until(() => g.probe.task?.gap, 20, 'the gap');
  const t = g.probe.task, d = g.plan().disc('sulky'), q = rim(d, t.right.out, FEET + .3);
  await g.until(() => { g.push(q.x - g.body.x, q.z - g.body.z); return g.probe.me.on; }, 6, 'the plank'); g.rest();
  await g.until(() => !g.probe.carried, 9, 'the lantern'); await g.until(() => g.probe.wanted, 9, 'the reel'); g.place.stop();
});

const RIGHT = [['quiet', 'a', 'hurt'], ['quiet', 'b', 'ready'], ['hurt', 'a', 'hurt'], ['hurt', 'b', 'hurt'], ['ready', 'a', 'quiet'], ['ready', 'b', 'ready']];
test('the new one: six bridges and two keys, as the queue asks for them', async () => {
  const shared = {}, g = await head('neos', shared); await g.landed();
  await g.until(() => g.probe.wanted?.key === 'quiet', 12, 'the first hook that blinks');
  await g.key('quiet');
  for (const [i, [from, l, to]] of RIGHT.entries()) {
    await g.until(() => g.probe.wanted?.reel === `${from}-${l}`, 20, `the reel ${from}-${l}`);
    await g.tie(from, l, to);
    if (i === 1) { await g.until(() => g.probe.wanted?.key === 'ready', 20, 'the second hook'); await g.key('ready'); }
  }
  await g.until(() => g.probe.over, 20, 'the end'); await g.tick(200);
  assert.deepEqual(g.won.filter(w => w[0] === 'won'), [['won', DOORS.neos.skills.won, { spot: 'head-neos', hard: 1, quiet: true }]]);
  assert.deepEqual(g.won.at(-1), ['award', 'first-try']);
  for (const w of ['', 'a', 'b', 'aa', 'ab', 'ba', 'bb']) assert.ok(g.said.includes(HEADS.neos.fine[w]), `never said: ${HEADS.neos.fine[w]}`);
  assert.equal(shared.neos.undone, undefined); assert.equal(shared.neos.built.text, text(machine(DOORS.neos))); g.place.stop();
  const again = await head('neos', shared); await again.landed(); assert.ok(again.probe.over); again.place.stop();
});

test('the new one: a bridge that leads astray is shown, then asked about, then given away', async () => {
  const g = await head('neos'); await g.landed(); await g.key('quiet'); await g.key('ready');
  for (const b of RIGHT) await g.tie(...(b[0] === 'ready' && b[1] === 'a' ? ['ready', 'a', 'ready'] : b));
  await g.until(() => g.said.includes(HEADS.neos.trips.baa), 30, 'baa');
  assert.ok(!g.probe.over);
  const wrong = async to => { await g.fly('ready'); const r = g.plan().disc('ready').reels.a; await g.walk(r.x, r.z, .42); await g.use('reel-ready-a'); await g.tie('ready', 'a', to); await g.tick(150); };
  for (const to of ['hurt', 'ready']) await wrong(to);
  await g.until(() => g.won.some(w => w[0] === 'lost'), 10, 'game.lost');
  for (const to of ['hurt', 'ready']) await wrong(to);
  await g.until(() => g.said.some(s => s === 'Εγώ θα γινόμουν Ήσυχος.'), 12, 'the piece that is given');
  await wrong('quiet'); await g.until(() => g.probe.over, 25, 'the end');
  await g.until(() => g.won.at(-1)[0] === 'won', 12, 'the end of the river');
  assert.deepEqual(g.won.at(-1)[1], DOORS.neos.skills.helped); g.place.stop();
});

test('the new one: the thought can be taken up, and the word that stopped is walked in the mind as it is', async () => {
  const g = await head('neos'); await g.landed(); await g.key('quiet');
  await g.until(() => g.probe.wanted?.reel === 'quiet-a', 20, 'the gap'); await g.tick(40);
  const t = () => g.place.spots.find(s => s.id === 'thought').who;
  await g.fly('quiet'); await g.walk(t().x, t().z, .5); await g.use('thought');
  assert.ok(g.probe.carried); assert.ok(await follow(g)); await g.until(() => !g.probe.carried, 12, 'the end of the walk');
  await g.tick(60); await g.tie('quiet', 'a', 'hurt'); await g.until(() => g.probe.wanted?.reel === 'quiet-b', 20, 'the next customer'); g.place.stop();
});

test('whatever somebody presses, the head goes on, and whoever then builds it right gets to the end', async () => {
  for (const [id, seed] of [['voula', 1], ['voula', 2], ['voula', 3], ['neos', 4], ['neos', 5], ['neos', 6]]) {
    let x = seed * 7919; const rnd = () => (x = x * 16807 % 2147483647) / 2147483647, g = await head(id); await g.landed();
    for (let i = 0; i < 150 && !g.probe.over; i++) {
      const a = rnd() * 6.3; if (rnd() < .8) g.push(Math.sin(a), Math.cos(a)); else g.rest();
      const near = Math.hypot(g.body.x - g.plan().tube.x, g.body.z - g.plan().tube.z) < 1.2;
      if (rnd() < .3 && !near) g.place.on.jump(); if (rnd() < .4) g.offered()?.do(); if (rnd() < .06) g.place.on.key('KeyQ');
      await g.tick(1 + Math.floor(rnd() * 14));
      assert.ok(Number.isFinite(g.body.x + g.body.z) && Math.abs(g.body.x) < 9 && Math.abs(g.body.z) < 9, `${id} ${seed}: at ${g.body.x}, ${g.body.z}`);
      if (g.probe.carried && g.probe.task && rnd() < .5) await follow(g);
    }
    g.rest();
    for (let n = 0; g.probe.carried && n < 12; n++) await follow(g);
    await g.until(() => !g.probe.me.air && !g.probe.carried, 20, 'both feet on a disc'); g.place.on.key('KeyQ'); await g.tick(30);
    const door = DOORS[id], right = machine(door);
    for (const [q, l, to] of right.moves) {
      if (g.probe.over || g.probe.m.moves.some(b => b[0] === q && b[1] === l && b[2] === to)) continue;
      if (g.probe.m.moves.some(b => b[0] === q && b[1] === l)) { await g.fly(q); const r = g.plan().disc(q).reels[l]; await g.walk(r.x, r.z, .42); await g.use(`reel-${q}-${l}`); }
      await g.tie(q, l, to);
    }
    if (id === 'neos') for (const q of right.states) if (!g.probe.over && right.finals.includes(q) !== g.probe.m.finals.includes(q)) await g.key(q);
    if (id === 'voula' && !g.probe.over && !g.probe.m.finals.includes('sulky')) {
      const hurt = g.probe.m.finals.includes('hurt'); if (hurt) await g.key('hurt'); else { const k = g.place.spots.find(s => s.id.startsWith('key-') && s.reach && g.probe.fallen === s.id.slice(4)); await g.fly(k.id.slice(4)); await g.walk(k.x, k.z, .4); await g.use(k.id); }
      await g.key('sulky');
    }
    await g.until(() => g.probe.over, 40, `the end after ${seed}`); g.place.stop();
  }
});

test('leaving in the middle of anything leaves nothing behind', async () => {
  for (const secs of [.1, 1, 3, 6]) { const g = await head('neos'); await g.tick(secs * 30); g.place.stop(); assert.equal(g.labels.size, 0); await g.tick(5); assert.equal(g.game.hero.jumps, true); }
});
