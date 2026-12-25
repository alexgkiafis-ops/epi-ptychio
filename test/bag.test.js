/* His bag (user, 25/12/2026: «I can enter classroom and go to the adventure without taking the bag from the grandma in the intro»). Nobody goes to the class
   without it, whichever way he comes to the door, and whoever is past the door without it, in an older save, has it from her where he meets her next.
   How the picture shows her is looked at in a browser. */
import test from 'node:test';
import assert from 'node:assert/strict';
import { GRANNY } from '../src/content/talk.js';
import { hasBag } from '../src/content/bag.js';
import { HILL } from '../src/courses/k25/coast/lines.js';
import { body, move } from '../src/engine/physics.js';
import { createStage } from '../src/game/stage.js';
import { createSave, save } from '../src/game/save.js';
import { DOORS, world } from '../src/world/layout.js';
import { live } from '../src/world/spots.js';

const K25 = DOORS.find(d => d.id === 'k25'), soon = () => new Promise(r => { setImmediate(r); });

/** The yard without a picture, with real scenes, walls and a real save. */
function yard({ mem = {}, been = false, place: at = null } = {}) {
  const campus = save.course('campus').places, k25 = save.course('k25').places;
  campus.yard = mem; if (been) k25['k25/coast'] = { seen: true }; else delete k25['k25/coast'];
  const said = [], went = [], goals = [], looks = [], held = [], bags = [], seat = { x: -.4, y: 1.6, z: 4.2 };
  const ui = { saying: false }, hush = () => { ui.saying = false; };
  for (const s of world.solids.filter(s => s.barrier === 'k25')) world.solids.splice(world.solids.indexOf(s), 1);   /* what a test that broke has left */
  const stage = createStage({ seen: () => false, saw() {}, get line() { return said.length; }, get saying() { return ui.saying; }, typing: false, finish() {}, hush, say(who, text) { ui.saying = true; said.push(text); return said.length; }, look(t) { looks.push(t); return 0; }, hold(yes) { held.push(yes); }, fail(id, e) { throw e; }, long() {}, pose() {} });
  const game = {
    mem: campus.yard, time: 0, mode: 'play', about: null, ui, keep() {}, fetch() {}, sound() {}, hero: { x: K25.x, y: 0, z: K25.z + 1.6, bag: yes => bags.push(yes), act() {} }, audio: { near() {} }, progress: () => ({ bar: 0 }),
    say(l, o) { said.push(l.text ?? l); game.about = o?.about ?? null; }, goal: (text, o) => goals.push({ text, ...o }), resume: to => went.push(to), scene: (id, script, o) => stage.play(`yard/${id}`, script, o)
  };
  const doors = { k25: 0 }, offers = [], g = { at: seat, giving: false, busy: false, here() {}, has() {}, offer(yes) { offers.push(yes); }, give(to, done) { done(); } };
  const place = live(game, { world, setDoor: (id, v) => { doors[id] = v; }, knock() {}, update() {}, guard: { scold() {} }, granny: g });
  place.start(null);
  const spot = id => place.spots.find(s => s.id === id);
  /** Seconds go by with him at x, z. Every line is read after one second, as by E. */
  const run = async (secs, x = game.hero.x, z = game.hero.z) => { game.hero.x = x; game.hero.z = z; for (let t = 0, line = 0; t < secs; t += .05) { game.time += .05; stage.update(.05); place.update(.05, game.time, { x, y: 0, z }); if (ui.saying && (line += .05) > 1) { line = 0; hush(); stage.next(); } await soon(); } };
  /** He runs at the door for two seconds. → how far north he comes: beyond K25.z he is inside */
  const push = () => { const b = body(K25.x, 0, K25.z + 1.6); for (let i = 0; i < 120; i++) { b.vz = -4; b.vy = 0; move(world, b, 1 / 60, 20); } return b.z; };
  return { game, place, said, went, goals, looks, held, bags, doors, offers, seat, run, push, spot, mem: campus.yard };
}
const door = [K25.x, K25.z + 1.2], her = [.8, 4.2], shows = (y, text) => { const g = y.goals.at(-1); assert.equal(g.text, text); assert.ok(Math.hypot(g.at.x - y.seat.x, g.at.z - y.seat.z) < .1, 'the arrow stands over grandma'); };

test('whoever never talks to her and runs to the door: she calls after him, he sees what she holds, and one E gives it to him', async () => {
  const y = yard();
  await y.run(1, -4.6, 1.4); assert.deepEqual(y.said, [], 'nothing before he goes to the door'); shows(y, GRANNY.goals.talk);
  await y.run(3, ...door);
  assert.deepEqual(y.said, [GRANNY.calls], 'she calls once, by herself, before he touches anything');
  assert.ok(y.looks[0]?.from && Math.hypot(y.looks[0].at.x - y.looks[0].from.x, y.looks[0].at.z - y.looks[0].from.z) < 5, 'the picture shows her from nearby'); assert.equal(y.held.at(-1), false, 'and he is free again');
  assert.equal(y.offers.at(-1), true, 'she holds the bag out'); shows(y, GRANNY.goals.bag);
  assert.equal(y.doors.k25, 0, 'the door does not open'); assert.ok(y.push() > K25.z, 'and it is solid');
  /* However he tries: E, leaning on it, from inside the frame. She says it again, without the picture. */
  const films = y.looks.length;
  y.spot('k25').do(); await y.run(2, ...door); y.place.on.insist({ barrier: 'k25' }); await y.run(2, ...door); assert.equal(y.said.length, 2, 'who goes on pushing does not hear the same again at once');
  await y.run(5, ...door); y.place.on.insist({ barrier: 'k25' }); await y.run(2, ...door); await y.run(.1, K25.x, K25.z - .6);
  assert.deepEqual([y.went, y.said], [[], [GRANNY.calls, GRANNY.calls, GRANNY.calls]]); assert.equal(y.looks.length, films, 'the picture is taken from him only once');
  /* Every other door is as it was. */
  for (const d of DOORS.filter(d => !d.open)) { const n = y.said.length; y.spot(d.id).do(); assert.notEqual(y.said.at(-1), GRANNY.calls, d.id); assert.equal(y.said.length, n + 1); }
  assert.ok(!world.solids.some(s => s.barrier && DOORS.some(d => d.id === s.barrier && d.id !== 'k25')));
  /* Back to her: one E, and the bag is his. Then the door is a door. */
  await y.run(1.2, ...her); assert.equal(y.spot('granny').verb(), GRANNY.bag.verb); y.spot('granny').do(); assert.ok(hasBag()); await y.run(6, ...her); assert.ok(y.said.includes(GRANNY.then[0]));
  await y.run(1.5, ...door); assert.ok(y.doors.k25 > .9); assert.ok(y.push() < K25.z - .3, 'one walks in'); y.spot('k25').do(); assert.deepEqual(y.went, ['k25']);
  assert.ok(!world.solids.some(s => s.barrier === 'k25'), 'nothing of it is left in the way');
});

test('a reload in the middle, wherever that is: it goes on from there, and never without the bag', async () => {
  for (const [name, upTo] of [['nobody has said anything', async () => {}], ['she has called', async y => y.run(.3, ...door)], ['she has called and he has read it', async y => y.run(3, ...door)], ['she has told him and holds it out', async y => { await y.run(.2, ...her); y.spot('granny').do(); await y.run(4, ...her); }]]) {
    const first = yard(); await upTo(first); assert.ok(!hasBag(), name);
    const y = yard({ mem: JSON.parse(JSON.stringify(first.mem)) });
    await y.run(3, ...door); assert.ok(y.push() > K25.z, name); assert.equal(y.said.at(-1), GRANNY.calls, name); shows(y, GRANNY.goals.bag);
    await y.run(1.2, ...her); y.spot('granny').do(); assert.ok(hasBag(), `${name}: one E and he has it`); await y.run(5, ...her);
    y.spot('k25').do(); assert.deepEqual(y.went, ['k25'], name);
  }
  /* He takes it and reloads while she still talks. */
  const y = yard({ mem: { told: true, called: true, pack: true } }); await y.run(1.5, ...door); assert.deepEqual([y.said, y.doors.k25 > .9], [[], true]);
});

test('an older save, or one from a file: whoever has been in the village goes in without a word, and has the bag from her, once', async () => {
  const y = yard({ been: true }); await y.run(1.5, ...door); assert.deepEqual(y.said, []); assert.ok(y.doors.k25 > .9 && y.push() < K25.z - .3); y.spot('k25').do(); assert.deepEqual(y.went, ['k25']);
  /* In the yard she has it beside her for him too. */
  await y.run(.2, ...her); y.spot('granny').do(); await y.run(4, ...her); y.spot('granny').do(); assert.ok(hasBag());
  /* A file that was written in the class before he ever slept, read on another computer: he goes on there, and if he comes out into the yard, she has it. */
  const old = createSave({ store: () => null, now: () => 5 }); old.course('k25').at = 'k25'; old.course('k25').places.k25 = { seen: true }; old.course('campus').places.yard = { talks: 1 }; old.keep();
  const other = createSave({ store: () => null, now: () => 9 }); assert.equal(other.merge(old.text()).ok, true); assert.equal(other.course('k25').at, 'k25'); assert.ok(!other.course('campus').places.yard.pack);
  const out = yard({ mem: other.course('campus').places.yard }); await out.run(3, ...door); assert.deepEqual([out.went, out.said], [[], [GRANNY.calls]]);
  await out.run(1.2, ...her); out.spot('granny').do(); assert.ok(hasBag()); await out.run(5, ...her); out.spot('k25').do(); assert.deepEqual(out.went, ['k25']);
});

test('on the hill she has it with her: with her first words, and only for whoever comes without it', async () => {
  const { enter } = await import('./kit/place.js'), coast = await import('../src/courses/k25/coast/index.js');
  for (const bag of [false, true]) {
    const g = await enter(coast, { mem: { seen: true, hill: 'new' }, bag }); await g.run(.6);
    const { granny } = g.probe; g.stand(granny.x + 1, granny.z + .6); g.face(granny); await g.run(.3); await g.act(); await g.read(); await g.run(1);
    const lines = g.said.map(l => l[1]); assert.equal(lines.filter(l => l === HILL.bag[0]).length, bag ? 0 : 1, JSON.stringify(lines)); assert.ok(lines.includes(HILL.go)); assert.ok(hasBag(), 'now he has it');
    await g.act(); await g.read(); assert.ok(!g.said.slice(lines.length).some(l => /τσάντα σου, την ξέχασες/.test(l[1])), 'and she does not give it twice');
  }
  assert.ok([...HILL.bag, ...HILL.tower, HILL.go].join(' ').split(/\s+/).length <= 45, 'as many words as one listens to');
});
