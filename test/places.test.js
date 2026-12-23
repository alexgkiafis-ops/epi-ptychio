/* The places of the game, who remembers what in them, what the player can reach, and where the camera stands. No browser needed. */
import test from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readFileSync, readdirSync } from 'node:fs';
import { COURSES, PLACES, keeper, resumeAt, unlisted } from '../src/game/places.js';
import { createProgress } from '../src/game/progress.js';
import { createSave } from '../src/game/save.js';
import { unknown } from '../src/engine/input.js';
import { behind, createLens, portrait, still, wide } from '../src/engine/shot.js';
import { follow, look, reframe, track } from '../src/engine/camera.js';
import { DOORS, SPAWN, world } from '../src/world/layout.js';
import { live, nearest, within } from '../src/world/spots.js';
import { GRANNY } from '../src/content/talk.js';

const near = (a, b, e = 1e-6) => assert.ok(Math.abs(a - b) < e, `${a} is not ${b}`);

/* ---------- The list ---------- */
test('every place on the list exists and says what it has to', () => {
  const source = readFileSync(new URL('../src/game/places.js', import.meta.url), 'utf8');
  for (const [, file] of source.matchAll(/import\('(\.[^']+)'\)/g)) assert.ok(existsSync(new URL(file, new URL('../src/game/', import.meta.url))), `${file} is not there`);
  for (const [id, p] of Object.entries(PLACES)) {
    assert.ok(p.name && p.mood && typeof p.load === 'function', `${id} needs load, name and mood`);
    if (id.includes('/')) assert.equal(p.course, id.split('/')[0], `${id} belongs to the course in its name`);
    if (p.course) assert.ok(COURSES[p.course], `${id}: there is no course ${p.course}`);
  }
  for (const [id, c] of Object.entries(COURSES)) {
    assert.equal(PLACES[c.first]?.course, id, `the door of ${id} leads into it`);
    assert.ok(c.code && c.name && c.seats > 0 && c.saved && c.awards);
    for (const s of Object.values(c.saved)) assert.ok(s.name && s.line);
    for (const a of Object.values(c.awards)) assert.ok(a.name && a.text);
  }
});

test('a course goes on where the player was, if that place is still there', () => {
  const places = { yard: {}, a: { course: 'x' }, b: { course: 'x' }, c: { course: 'y' } }, courses = { x: { first: 'a' } };
  assert.deepEqual([null, 'b', 'gone', 'c', 'yard', 'toString'].map(at => resumeAt('x', at, places, courses)), ['a', 'b', 'a', 'a', 'a', 'a']);
});

test('the inside of something is never where a course goes on', () => {
  const places = { room: { course: 'c' }, head: { course: 'c', inner: true } }, courses = { c: { first: 'room' } };
  assert.equal(resumeAt('c', 'head', places, courses), 'room');
  assert.equal(resumeAt('c', 'room', places, courses), 'room');
});

test('a frame with a width stands back only as far as this screen needs to show it', () => {
  const to = {}, from = { x: 0, y: 6.5, z: 9.5 }, at = { x: 0, y: .6, z: -3.5 }, own = Math.hypot(13, 5.9);
  assert.equal(still(to, { from, at, across: 13.5 }, 1), 1); assert.ok(Math.abs(to.reach - own) < 1e-9, 'a wide screen stands where it was told');
  /* 390 x 844, where view.js opens the lens to a tangent of 1. */
  const upright = wide({ fov: 90, aspect: 390 / 844 });
  still(to, { from, at, across: 13.5 }, upright);
  assert.ok(Math.abs(to.reach * 390 / 844 - 6.75) < 1e-6, 'an upright phone shows exactly that much');
  assert.ok(to.reach < own * 1.05, 'and not twice as far');
  still(to, { from, at }, upright); assert.ok(Math.abs(to.reach - own * upright) < 1e-9, 'as before without it');
});

test('whoever is rescued and whatever is awarded anywhere in a course is on its list', () => {
  /* Otherwise the player reads the bare id. */
  const root = new URL('../src/courses/', import.meta.url);
  let found = 0;
  for (const file of readdirSync(root, { recursive: true })) {
    if (!file.endsWith('.js')) continue;
    const course = file.split(/[\\/]/)[0], code = readFileSync(new URL(file.replaceAll('\\', '/'), root), 'utf8');
    for (const [, how, id] of code.matchAll(/\.(award|rescue)\??\.?\(\s*['"`]([^'"`$]+)['"`]/g)) {
      found++;
      assert.ok(Object.hasOwn(COURSES[course][how === 'award' ? 'awards' : 'saved'], id), `src/courses/${file}: game.${how}('${id}'), but src/courses/${course}/class/seats.js has no ${id}`);
    }
  }
  assert.ok(found > 3, 'it does find them');
});

test('while we work on it, a place needs no line on the list', () => {
  const load = () => {}, files = Object.fromEntries(['class', 'skills', 'lodge', 'cellar'].map(f => [`./courses/k25/${f}/index.js`, load]));
  assert.deepEqual(unlisted(files), { 'k25/cellar': { name: 'cellar', mood: 'inside', course: 'k25', load } });
});

test('a way out is a rectangle from wall to wall, or a circle', () => {
  const door = { x: 0, z: 6, w: 2.4, d: 1 }, hole = { x: 3, z: 0, r: .6 };
  assert.deepEqual([[0, 6], [1.1, 5.6], [-1.1, 6.4], [0, 5.4], [1.3, 6]].map(p => within(door, ...p)), [true, true, true, false, false]);
  assert.deepEqual([[3, 0], [3.5, 0], [3.5, .5]].map(p => within(hole, ...p)), [true, true, false]);
});

test('a key that nobody has is noticed', () => {
  assert.deepEqual(unknown(['KeyA', 'Digit1', 'Numpad4', 'NumpadEnter', 'ArrowLeft', 'Space', 'ShiftLeft', 'Comma', 'F2']), []);
  const wrong = ['keyA', 'a', 'A', 'KeyΑ', 'Keya', '1', 'Left', 'space', ' ', 'ControlLeft'];
  assert.deepEqual(unknown(wrong), wrong);
});

test('a place is made once, and asked for again if it did not arrive', async () => {
  let loads = 0, made = 0, broken = true;
  const get = keeper(async (name, m) => { made++; return m; }, { a: { load: async () => { loads++; if (broken) throw new Error('no net'); return { name: 'a' }; } } });
  await assert.rejects(get('a'), /no net/);
  broken = false;
  const [x, y] = await Promise.all([get('a'), get('a')]);
  assert.ok(x === y && get.ready('a') === x);
  assert.deepEqual([loads, made], [2, 1]);
  await assert.rejects(get('b'), /no place called «b»/);
  await assert.rejects(get('toString'), /no place called/);
});

/* ---------- What it remembers ---------- */
const SKILLS = Object.fromEntries(['a', 'b', 'c', 'd'].map((id, i) => [id, { id, name: `Skill ${id}`, area: i < 2 ? 'One' : 'Two', simple: id }]));
const map = {
  SKILLS, skill: id => SKILLS[id], below: () => [], gap: id => ({ skill: id, trap: null }),
  grade: known => 2.5 * [...known.values()].filter(v => v >= .6).length, readiness: () => [{ id: '2026-06', name: 'Ιούνιος 2026', share: .5 }]
};
function course() {
  const shelf = new Map(), save = createSave({ store: () => ({ getItem: k => shelf.get(k) ?? null, setItem: (k, v) => shelf.set(k, v) }) }), told = [];
  let time = 1000;
  const courses = { x: { code: 'X', name: 'Ex', seats: 4, saved: { porter: { name: 'Porter', line: 'Hi' }, cat: { name: 'Cat', line: 'Mew' } }, awards: { fast: { name: 'Fast', text: 'Quick' } } } };
  return { save, told, p: createProgress({ save, courses, maps: { x: async () => map }, tell: t => told.push(t), now: () => time++ }) };
}

test('what is won, written and saved comes out in the notebook', async t => {
  t.mock.timers.enable({ apis: ['setTimeout'] });
  const { p, save, told } = course();
  assert.equal(p.model('x'), null, 'a door nobody has opened yet');
  assert.deepEqual(p.won('x', ['a'], {}), [], 'before the map is there nothing breaks');
  assert.ok(await p.study('x'));
  p.went('x', 'x/gate');
  const zero = p.of('x');
  assert.deepEqual([zero, p.of('x') === zero], [{ saved: 0, seats: 4, bar: 0, signed: 0, doors: 0 }, true]);
  p.lost('x', ['b'], { spot: 's' }); assert.equal(p.of('x'), zero, 'the same object while nothing in it changes');
  assert.deepEqual(p.won('x', ['a'], { hard: 3 }), ['a']);
  p.note('x', 'a'); p.note('x', 'a'); p.note('x', 'c'); p.rescue('x', 'cat'); p.rescue('x', 'cat'); p.rescue('x', 'porter'); p.award('x', 'fast');
  assert.deepEqual(told.map(t => [t.kind, t.title]), [['grade', '2,5 στα 10'], ['note', 'Skill a'], ['note', 'Skill c'], ['rescue', 'Cat'], ['rescue', 'Porter'], ['award', 'Fast']]);
  assert.deepEqual(p.of('x'), { saved: 2, seats: 4, bar: .25, signed: 0, doors: 0 });
  const m = p.model('x');
  assert.deepEqual([m.grade, m.bar, m.saved.map(s => s.name), m.awards[0].got > 0, m.exams.length], [2.5, .25, ['Cat', 'Porter'], true, 1]);
  assert.deepEqual(m.notes.map(n => [n.area, n.items.map(i => [i.id, i.fresh])]), [['One', [['a', true]]], ['Two', [['c', true]]]]);
  p.read('x');
  assert.ok(p.model('x').notes.every(n => n.items.every(i => !i.fresh)));
  /* The same grade again is no news. */
  p.lost('x', ['a']); p.lost('x', ['a']); p.lost('x', ['a']); p.won('x', ['a'], { hard: 3 });
  assert.equal(told.filter(t => t.kind === 'grade').length, 1);
  save.reset(); p.touch();
  assert.deepEqual([p.of('x').bar, p.of('x').saved, p.begun('x')], [0, 0, false], 'nothing is left of it after a reset');
  p.won('x', ['b'], { hard: 3 });
  assert.ok(save.course('x').skills.b, 'and what is learned from then on is kept');
});

test('two losses at one spot say what is missing', async t => {
  t.mock.timers.enable({ apis: ['setTimeout'] });
  const { p } = course();
  await p.study('x');
  p.lost('x', ['a'], { spot: 'gate' }); assert.equal(p.stuck('x', 'gate'), null);
  p.lost('x', ['a'], { spot: 'gate' }); assert.equal(p.stuck('x', 'gate').skill, 'a');
});

/* ---------- What is in reach ---------- */
test('a spot is offered to whoever stands by it and looks at it', () => {
  let open = true;
  const man = { x: 0, z: 5 }, list = [{ id: 'lever', x: 0, z: 0, w: 1, d: .2, when: () => open }, { id: 'man', who: man }, { id: 'up', x: 9, z: 0, y: 3 }];
  const at = (x, z, yaw, held, y) => nearest(list, x, z, yaw, held, y)?.id ?? null;
  assert.deepEqual([at(0, 1.4, Math.PI), at(0, 1.4, 0), at(.4, .5, 0), at(0, 2, Math.PI)], ['lever', null, 'lever', null], 'close by, the direction does not matter');
  open = false; assert.equal(at(0, 1.4, Math.PI), null);
  assert.equal(at(0, 3.6, 0), 'man'); man.z = 20; assert.equal(at(0, 3.6, 0), null); assert.equal(at(0, 18.6, 0), 'man');
  assert.deepEqual([at(9, .5, Math.PI, null, 0), at(9, .5, Math.PI, null, 3)], [null, 'up']);
  const lever = { id: 'l', x: 0, z: 0 };
  assert.deepEqual([nearest([lever], 0, 1.7, Math.PI, null), nearest([lever], 0, 1.7, Math.PI, lever)], [null, lever], 'what is held stays a little longer');
});

test('the yard: doors, the way back, and what each spot says', () => {
  const said = [], went = [], yard = { setDoor() {}, knock() {}, update() {}, guard: { scold() {} } };
  const p = { saved: 3, seats: 12, bar: .2 }, shown = [];
  const game = { say: (l, o) => said.push([l, o]), sound() {}, resume: c => went.push(c), fetch() {}, audio: { near() {} }, ui: { saying: false }, about: null, progress: () => p };
  const place = live(game, { ...yard, setDesks: s => shown.push(s), setBar: b => shown.push(b) });
  for (const s of place.spots) {
    assert.ok(s.id && s.verb && s.title && Number.isFinite(s.x + s.z), s.id);
    said.length = went.length = 0; s.do();
    if (s.id === 'k25') assert.deepEqual(went, ['k25']);
    else assert.ok(said.length === 1 && said[0][0].length > 1, `${s.id} has something to say`);
  }
  assert.equal(place.spawn(null), SPAWN);
  for (const d of DOORS) { const s = place.spawn(`${d.id}/somewhere`); near(Math.hypot(s.x - d.x, s.z - d.z), 1.5); assert.ok(Math.abs(s.x) < 15 && Math.abs(s.z) < 12, `${d.id} opens to the yard`); }
  const k25 = DOORS.find(d => d.id === 'k25');
  went.length = 0;
  place.update(.016, 0, { x: 0, y: 0, z: 0 }); assert.deepEqual([went.length, shown], [0, [.25, .2]]);
  place.update(.016, 0, { x: 0, y: 0, z: 0 }); assert.equal(shown.length, 2, 'the pile is only touched when something changed');
  place.update(.016, 0, { x: k25.x, y: 0, z: k25.z - .5 }); assert.deepEqual(went, ['k25']);
  said.length = 0; place.on.insist({ barrier: 'nobody' }); place.on.insist({ barrier: 'van' }); assert.equal(said.length, 2);
});

/* ---------- Where the picture is taken from ---------- */
const who = { x: 0, y: 0, z: 0, yaw: 0, moving: false }, empty = { solids: [] };
test('the camera goes from one shot to the next without a jump, whatever moves meanwhile', () => {
  const lens = createLens(), to = {}, c = follow(0), man = { x: 3, y: 0, z: 2, yaw: 1 }, me = { ...who }, DT = 1 / 60;
  let shot = t => behind(t, c), last = null, most = 0;
  const run = secs => { for (let t = 0; t < secs; t += DT) {
    me.x += .03; man.z += .01; track(c, empty, me, DT); shot(to); lens.take(to, DT, empty);
    const { x, y, z } = lens.eye; if (last) most = Math.max(most, Math.hypot(x - last.x, y - last.y, z - last.z)); last = { x, y, z };
  } };
  run(1); assert.ok(most < .1);
  shot = portrait(empty, man, me, {}, 0, 1); lens.go(.7); run(.3);
  shot = t => still(t, { from: { x: 0, y: 9, z: 0 }, at: { x: 0, y: 0, z: 0 } }, 1); lens.go(.7); run(1.5);
  near(lens.eye.y, 9); near(lens.eye.pitch, Math.PI / 2);
  shot = t => behind(t, c); lens.go(.8); run(1);
  assert.ok(most < .75, `at most ${most.toFixed(2)} m in a frame`);
  near(lens.eye.x, c.x); near(lens.eye.z, c.z);
  lens.go(1); lens.k = 1; shot = t => still(t, { from: { x: 0, y: 5, z: 9 }, at: { x: 0, y: 0, z: 0 } }, 1); run(DT / 2); near(lens.eye.z, 9);
});

test('a frame keeps the player in control and gives back the old view', () => {
  const c = follow(0), DT = 1 / 60, stand = n => { for (let i = 0; i < n; i++) track(c, empty, { ...who, moving: true, yaw: 1 }, DT); };
  look(c, 0, .1); const pitch = c.pitch;
  reframe(c, { pitch: .9, reach: 9 }); stand(200);
  near(Math.hypot(c.x - c.tx, c.y - c.ty, c.z - c.tz), 9, .01); assert.equal(c.yaw, 0, 'it does not drift');
  look(c, -.5, 0); assert.equal(c.yaw, .5);
  reframe(c, null); stand(1); assert.equal(c.pitch, pitch); near(Math.hypot(c.x - c.tx, c.y - c.ty, c.z - c.tz), 5.2, .01);
  assert.equal(wide({ fov: 55, aspect: 16 / 9 }).toFixed(2), '1.00'); assert.ok(wide({ fov: 90, aspect: 390 / 844 }) > 1.5);
});

test('a frame that follows steps back on a narrow screen only as far as across needs', () => {
  const upright = wide({ fov: 90, aspect: 390 / 844 }), shown = 2 * 390 / 844, to = {};   /* metres from side to side, for each one of distance */
  const stands = (f, w) => { const c = follow(0); c.wide = w; reframe(c, f); track(c, empty, who, 1 / 60, true); return [Math.hypot(c.x - c.tx, c.y - c.ty, c.z - c.tz), behind(to, c)]; };
  near(stands({ pitch: .8, reach: 8, across: 7 }, upright)[0], 8, .01);
  const [far, k] = stands({ pitch: .8, reach: 8, across: 12 }, upright);
  near(far * shown, 12, .02); near(k, far / 8, 1e-3);
  assert.ok(stands({ pitch: .8, reach: 8 }, upright)[0] < 9, 'nobody becomes a dot because the place did not say');
  near(stands({ pitch: .8, reach: 8, across: 12 }, 1)[0], 8, .01);
  assert.deepEqual(stands(null, upright).map(v => +v.toFixed(2)), [5.2, 1], 'without a frame it is as near as on any screen');
});

test('a portrait finds room beside a wall, and never stands in it', () => {
  const walls = world.solids.filter(s => s.tag === 'wall');
  assert.ok(walls.length);
  for (let i = 0; i < 40; i++) {
    const a = i / 40 * 2 * Math.PI, man = { x: 14.3, y: 0, z: -4, yaw: a }, me = { x: man.x - 1.6 * Math.abs(Math.cos(a)), y: 0, z: man.z + 1.6 * Math.sin(a) }, to = {};
    const lens = createLens();
    portrait(world, man, me, {}, a, 1)(to); lens.take(to, 1 / 60, world);
    const { x, y, z } = lens.eye;
    assert.ok(!walls.some(s => y > s.y0 && y < s.y1 && x > s.x0 && x < s.x1 && z > s.z0 && z < s.z1), `the lens is in a wall at ${x.toFixed(1)}, ${z.toFixed(1)}`);
    assert.ok(to.reach > .9, `there was room: ${to.reach}`);
  }
});

/* ---------- With the real map of Κ25 ---------- */
test('a mistake is known by the first words of its sign, and only when they fit one', async t => {
  const errors = t.mock.method(console, 'error', () => {}), shelf = new Map();
  const save = createSave({ store: () => ({ getItem: k => shelf.get(k) ?? null, setItem: (k, v) => shelf.set(k, v) }) });
  const p = createProgress({ save, courses: COURSES, maps: { k25: () => import('../src/courses/k25/skills/index.js') } });
  p.lost('k25', ['dfa-run'], { spot: 'x', sign: 'Αλλάζει κατάσταση' });   /* nothing happens before the map is here */
  assert.equal(await p.study('k25'), true);
  const { skill } = await import('../src/courses/k25/skills/index.js'), { sign } = skill('dfa-run').traps.find(t => t.fix);
  for (let i = 0; i < 2; i++) p.lost('k25', ['dfa-run'], { spot: 'a', sign: sign.slice(0, 24) });
  assert.equal(errors.mock.callCount(), 0);
  assert.equal(p.stuck('k25', 'a').trap.sign, sign);
  p.lost('k25', ['dfa-run'], { spot: 'b', sign: 'no such words' }); p.lost('k25', ['dfa-run'], { spot: 'b', sign: 'Λέει' });
  assert.equal(errors.mock.callCount(), 2, 'words that fit none, or many, are told to whoever wrote them');
});

test('a note of the real map has its two examples', async () => {
  const shelf = new Map(), save = createSave({ store: () => ({ getItem: k => shelf.get(k) ?? null, setItem: (k, v) => shelf.set(k, v) }) });
  const p = createProgress({ save, courses: COURSES, maps: { k25: () => import('../src/courses/k25/skills/index.js') } });
  await p.study('k25'); p.note('k25', 'dfa-run');
  const [{ area, items: [note] }] = p.model('k25').notes;
  for (const k of ['name', 'simple', 'yes', 'no', 'formal']) assert.ok(note[k], k);
  assert.ok(area);
});

test('our own test places are never on the list of the game', async () => {
  const ours = (await import('../src/game/dev.js')).PLACES;
  for (const id of Object.keys(ours)) assert.ok(!Object.hasOwn(PLACES, id), id);
});

/* The first minute of the game: somebody calls, the bag falls on whoever passes, and only then does the door open. */
test('granny keeps the bag until somebody passes, and nobody goes in without it', () => {
  const said = [], went = [], bags = [], seen = [], granny = { at: { x: 0, y: 2.8, z: -1 }, has: yes => seen.push(yes), point() {}, falling: false, drop(to, done) { seen.push('drop'); done(); } };
  const now = { saved: 0, seats: 12, bar: 0, signed: 0, doors: 0 }, mem = {}, open = [];
  const game = { mem, keep() {}, hero: { x: 0, y: 0, z: 0, bag: (n, o) => bags.push([n, !!o?.full]) }, say: l => said.push(l), sound() {}, shake() {}, label: () => ({ remove() {} }), resume: c => went.push(c), fetch() {}, audio: { near() {} }, ui: { saying: false }, mode: 'play', progress: () => now };
  const yard = { granny, setDoor: (id, yes) => open.push(yes), setDesks() {}, setBar() {}, knock() {}, update() {}, guard: { scold() {} } }, k25 = DOORS.find(d => d.id === 'k25');
  const place = live(game, yard), door = place.spots.find(s => s.id === 'k25'), who = { x: -4.6, y: 0, z: 1.4 }, run = secs => { for (let t = 0; t < secs; t += .05) place.update(.05, 0, who); };
  place.start(null); run(1);
  assert.deepEqual([said, bags, seen, door.when()], [[GRANNY.hello], [], [true], false], 'she calls, and the bag stays where it is');
  who.x = 0; who.z = .8; run(.2);
  assert.deepEqual([bags, mem.bag, door.when(), said.at(-1)], [[[12, true]], true, true, GRANNY.bag]);
  run(3); assert.equal(said.at(-1), GRANNY.bag);
  who.x = k25.x; who.z = k25.z + 5.5; run(.2); assert.equal(said.at(-1), GRANNY.go, 'the last word is shouted after him');
  who.x = 0; who.z = 0; run(45); assert.equal(said.at(-1), GRANNY.lost, 'whoever strolls about is reminded');
  now.signed = 1; now.doors = 1; now.saved = 1; place.start('k25'); assert.deepEqual([bags.at(-1), seen.at(-1)], [[11, false], false], 'afterwards the bag has as many as are not signed');
  const talk = place.spots.find(s => s.id === 'granny'); run(1); said.length = 0;
  talk.do(); assert.equal(said.at(-1), GRANNY.visit.desk, 'she saw the desk leave the pile');
  for (const line of [...GRANNY.turns, GRANNY.turns.at(-1)]) { talk.do(); assert.equal(said.at(-1), line); }

  const late = live({ ...game, mem: {}, progress: () => ({ ...now, saved: 0, signed: 0, doors: 0 }) }, yard);
  late.start(null); late.update(.2, 0, { x: 9, y: 0, z: 0 }); late.update(.2, 0, { x: k25.x, y: 0, z: k25.z + 3 }); assert.equal(seen.at(-1), 'drop', 'whoever runs round her gets it thrown');
});
