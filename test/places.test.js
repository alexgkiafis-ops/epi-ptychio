/* The places of the game, who remembers what in them, what the player can reach, and where the camera stands. No browser needed. */
import test from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readFileSync, readdirSync } from 'node:fs';
import { COURSES, PLACES, entrance, keeper, resumeAt, unlisted, wakes, ways } from '../src/game/places.js';
import { createProgress, slip } from '../src/game/progress.js';
import { createSave, save } from '../src/game/save.js';
import { unknown } from '../src/engine/input.js';
import { APART, ASKEW, NEARLY, behind, createLens, portrait, still, wide } from '../src/engine/shot.js';
import { follow, look, reframe, track } from '../src/engine/camera.js';
import { DOORS, SPAWN, world, worldAt } from '../src/world/layout.js';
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
  const load = () => {}, files = Object.fromEntries(['class', 'skills', 'coast', 'cellar'].map(f => [`./courses/k25/${f}/index.js`, load]));
  assert.deepEqual(unlisted(files), { 'k25/cellar': { name: 'cellar', mood: 'inside', course: 'k25', load } });
});

test('the menu offers a way out of every place but the yard, and the same room again where the place can forget', () => {
  const places = { yard: {}, k25: { course: 'k25' }, 'k25/lodge': { course: 'k25' }, 'k25/head': { course: 'k25', inner: true }, shed: {} }, courses = { k25: { first: 'k25' } }, w = (name, place) => ways(name, place, places, courses);
  assert.deepEqual(w('yard', { restart() {}, exit: { to: 'k25' } }), { restart: false, leave: null }, 'nothing to undo in the yard, and nowhere to go back to');
  assert.deepEqual(w('k25/head', { restart() {}, leave: { to: 'k25/lodge', with: { door: 'voula' } } }), { restart: true, leave: { to: 'k25/lodge', with: { door: 'voula' } } }, 'what the place says');
  const row = { name: 'Ξεκίνα αυτή τη μηχανή από την αρχή', sub: 'φεύγουν μόνο τα βέλη που έβαλες' };
  assert.deepEqual(w('k25/coast', { restart() {}, begun: () => row, leave: { to: 'k25' } }).restart, row, 'out in a country it is a machine, and the place says so');
  assert.equal(w('k25/coast', { restart() {}, begun: () => null, leave: { to: 'k25' } }).restart, false, 'and no machine begun: nothing to begin again');
  assert.deepEqual(w('k25/lodge', { exit: { x: 0, z: 0, r: 1, to: 'k25' } }), { restart: false, leave: { to: 'k25' } }, 'else through its own exit');
  assert.deepEqual(w('k25', { exit: { x: 0, z: 4, w: 2, d: 1 } }), { restart: false, leave: { to: 'yard' } }, 'an exit that names no place leads to the yard');
  assert.deepEqual(w('k25/head', {}), { restart: false, leave: { to: 'k25' } }, 'else to the classroom of its course');
  assert.deepEqual(w('k25', {}).leave, { to: 'yard' }); assert.deepEqual(w('shed', {}).leave, { to: 'yard' }, 'else to the yard');
  for (const name of Object.keys(PLACES)) assert.equal(!!ways(name, {}).leave, name !== 'yard', name);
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
  assert.ok(await p.study('x'));
  p.went('x', 'x/gate');
  const zero = p.of('x');
  assert.deepEqual([zero, p.of('x') === zero], [{ saved: 0, seats: 4, bar: 0 }, true]);
  p.lost('x', ['b'], { spot: 's' }); assert.equal(p.of('x'), zero, 'the same object while nothing in it changes');
  assert.deepEqual(p.won('x', ['a'], { hard: 3 }), ['a']);
  p.note('x', 'a'); p.note('x', 'a'); p.note('x', 'c'); p.rescue('x', 'cat'); p.rescue('x', 'cat'); p.rescue('x', 'porter'); p.award('x', 'fast');
  assert.deepEqual(told.map(t => [t.kind, t.title]), [['grade', '2,5 στα 10'], ['note', 'Skill a'], ['note', 'Skill c'], ['rescue', 'Cat'], ['rescue', 'Porter'], ['award', 'Fast']]);
  assert.deepEqual(p.of('x'), { saved: 2, seats: 4, bar: .45 }, 'two who are awake, and all skills together count as one more');
  p.won('x', ['d'], {}); near(p.of('x').bar, (2 + 1 / 3) / 5, 1e-9); save.course('x').skills.d.won = 0; p.touch();   /* one usual win moves the bar */
  const m = p.model('x');
  assert.deepEqual([m.grade, m.bar, m.saved.map(s => s.name), m.awards[0].got > 0, m.exams.length], [2.5, .45, ['Cat', 'Porter'], true, 1]);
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

test('the start screen knows where he was and what he was about to do there', async () => {
  const { p, save } = course();
  assert.equal(p.doing('x'), null, 'nobody has been there');
  p.does('x', 'x/gate'); assert.deepEqual(p.doing('x'), { place: 'x/gate', text: null });
  p.does('x', 'x/gate', 'Πήγαινε στην πόρτα'); p.does('x', 'x/gate'); assert.deepEqual(p.doing('x'), { place: 'x/gate', text: 'Πήγαινε στην πόρτα' }, 'coming back to the same place does not forget it');
  p.does('x', 'x/hill'); assert.deepEqual(p.doing('x'), { place: 'x/hill', text: null }, 'and in another place it is not asked of him');
  save.reset(); assert.equal(p.doing('x'), null);
});

test('a skill that is learned in two steps has a page for each in the notebook, and they come one by one', async t => {
  t.mock.timers.enable({ apis: ['setTimeout'] });
  const { save } = course(), told = [], two = { ...map, pages: s => s.id === 'a' ? [['a', { ...s, name: 'First step', simple: 'one' }], ['a-more', s]] : [[s.id, s]] };
  const p = createProgress({ save, courses: { x: { code: 'X', name: 'Ex', seats: 0, saved: {}, awards: {} } }, maps: { x: async () => two }, tell: m => told.push(m), now: () => 1 }), items = () => p.model('x').notes.flatMap(n => n.items.map(i => [i.id, i.name, i.simple]));
  await p.study('x'); p.went('x', 'x/gate');
  p.note('x', 'a'); assert.deepEqual(items(), [['a', 'First step', 'one']]);
  p.note('x', 'a-more'); assert.deepEqual(items(), [['a', 'First step', 'one'], ['a-more', 'Skill a', 'a']]); assert.deepEqual(told.filter(m => m.kind === 'note').map(m => m.title), ['First step', 'Skill a']);
});

test('what is won before the map of skills is here waits in the save, and counts once', async t => {
  t.mock.timers.enable({ apis: ['setTimeout'] });
  const errors = t.mock.method(console, 'error', () => {}), shelf = new Map(), told = [], calm = () => new Promise(setImmediate);
  let net = false, asked = 0, time = 1000;
  const open = () => { const save = createSave({ store: () => ({ getItem: k => shelf.get(k) ?? null, setItem: (k, v) => shelf.set(k, v) }), now: () => time }); return { save, p: createProgress({ save, now: () => time,
    courses: { x: { code: 'X', name: 'Ex', seats: 4, saved: {}, awards: {} } }, maps: { x: async () => { asked++; if (!net) throw new Error('no net'); return map; } }, tell: t => told.push(t) }) }; };
  const one = open();
  assert.equal(await one.p.study('x'), false);
  assert.deepEqual(one.p.won('x', ['a'], { spot: 'door', hard: 3 }), []); one.p.lost('x', ['b'], { spot: 'gate' }); one.p.lost('x', ['b'], { spot: 'gate' }); one.p.won('x', ['c'], {}); one.p.note('x', 'a');
  assert.deepEqual(told.map(t => t.kind), ['note', 'note'], 'the player is told, once, that it will count');
  const m = one.p.model('x');
  assert.ok(m.late && m.notes[0].items.length === 1 && /δίκτυο/.test(m.notes[0].items[0].simple), 'the notebook does not look wiped');
  time = 5000; one.save.keep(); t.mock.timers.tick(500);
  /* It is asked for again by itself, less and less often, and one line in the console is enough. */
  t.mock.timers.tick(5000); await calm(); t.mock.timers.tick(5000); await calm(); assert.equal(asked, 2); t.mock.timers.tick(5000); await calm(); assert.equal(asked, 3);
  assert.equal(errors.mock.calls.filter(c => !/ExperimentalWarning/.test(c.arguments[0])).length, 1);   /* Node 22 also warns there that its own mock timers are new */
  const text = one.save.text(), two = open();   /* another day, with a network */
  net = true; told.length = 0;
  assert.equal(await two.p.study('x'), true);
  const { skills } = two.save.course('x');
  assert.deepEqual([skills.a.won, skills.b.open, skills.c.won, two.p.stuck('x', 'gate').skill], [3, -2, 1, 'b']);
  assert.deepEqual(told.map(t => t.title), ['2,5 στα 10']); assert.equal(two.p.model('x').late, false);
  two.save.merge(text); two.p.touch(); assert.equal(skills.c.won, 1, 'the old file does not make it count twice');
  t.mock.timers.tick(5000); await calm();
  const three = open(); net = false; three.p.study('x'); const { bar, grade } = { ...three.p.model('x'), ...three.p.of('x') };
  near(bar, 1 / 15, 1e-9); assert.equal(grade, 2.5, 'without the map it says what it said the last time');
});

test('many messages become one slip, and the rarest has it', () => {
  const n = title => ({ kind: 'note', title }), award = { kind: 'award', title: 'Θέμα 1α', text: 'Why' }, back = { kind: 'rescue', title: 'Η Λούπα', text: 'Hi' }, grade = { kind: 'grade', title: '2,5 στα 10' };
  assert.equal(slip([]), null); assert.equal(slip([award]), award); assert.deepEqual(slip([n('A')]), n('A'));
  assert.deepEqual(slip([n('A'), n('B'), n('C')]), { kind: 'note', title: '3 καινούργια', text: '' });
  assert.deepEqual(slip([n('A'), n('B'), n('C'), award]), { kind: 'award', title: 'Θέμα 1α', text: 'και 3 καινούργια στο σκονάκι' });
  assert.deepEqual(slip([n('A'), back]), { kind: 'rescue', title: 'Η Λούπα', text: 'και στο σκονάκι: A' });
  assert.deepEqual(slip([grade, n('A'), n('B'), back, award]), { kind: 'award', title: 'Θέμα 1α', text: 'και στην τάξη: Η Λούπα · 2,5 στα 10 · 2 καινούργια στο σκονάκι' }, 'nothing is dropped');
});

test('a question of a past exam that has been written counts there, and only there', async () => {
  const { EXAMS } = await import('../src/courses/k25/skills/exams.js'), skills = await import('../src/courses/k25/skills/index.js');
  for (const c of Object.values(COURSES)) for (const [award, w] of Object.entries(c.written ?? {})) {
    assert.ok(Object.hasOwn(c.awards, award), award);
    const { points, needs } = EXAMS[w.exam], full = Object.values(points).reduce((a, b) => a + b), q = Object.keys(points).find(q => String(needs[q]) === String(w.needs));
    assert.ok(q, `${award}: these are the needs of no question`); near(points[q] / full, w.points);
  }
  const p = createProgress({ save: createSave({ store: () => ({ getItem: () => null, setItem() {} }) }), courses: COURSES, maps: { k25: async () => skills } }), share = () => p.model('k25').exams.map(e => [e.id, +e.share.toFixed(3)]).filter(e => e[1]);
  await p.study('k25'); p.award('k25', 'june-1a'); assert.deepEqual([share(), p.model('k25').grade], [[['2026-06', .15]], 0]);
  for (const s of skills.SKILLS) p.won('k25', [s.id], { hard: 1, quiet: true });
  const m = p.model('k25'); near(m.exams[0].share, .15 + .85 / 3, .001); near(m.exams[1].share, 1 / 3, .001); near(m.bar, (1 + 1 / 3) / (COURSES.k25.seats + COURSES.k25.way.length + 1), .001); near(m.grade, 10 / 3, .01);
  assert.deepEqual([m.paper.name, m.paper.points], ['Ιούνιος 2026', .15], 'the exam he is filling in'); near(m.paper.today, m.exams[0].share); assert.ok(m.paper.today >= m.paper.points, 'today he would not get less than what he has written');
  /* nobody is promised an award that no open place gives: only what can be won today is listed, and what he has */
  for (const [id, c] of Object.entries(COURSES)) {
    const files = Object.entries(PLACES).filter(([, q]) => q.course === id).map(([name]) => name === id ? `courses/${id}/class/index.js` : `courses/${name}/index.js`), code = f => readFileSync(new URL(`../src/${f}`, import.meta.url), 'utf8'), parts = f => [...code(f).matchAll(/from '\.\/([\w-]+\.js)'/g)].map(m => f.replace('index.js', m[1])),   /* a place that is made of stations: each of them has its paper */
      given = new Set(files.flatMap(f => [f, ...parts(f)]).flatMap(f => [...code(f).matchAll(/(?:game\.award\(|\baward: )'([^']+)'/g)].map(a => a[1])));
    assert.deepEqual([...c.now].sort(), Object.keys(c.awards).filter(a => given.has(a)).sort(), `${id}: now`);
  }
  const listed = () => p.model('k25').awards.map(a => a.id).sort(), now = [...COURSES.k25.now].sort(); assert.deepEqual(listed(), now); p.award('k25', 'fewest'); assert.deepEqual(listed(), [...now, 'fewest'].sort(), 'what he has stays, wherever it came from');
  for (const c of Object.values(COURSES)) for (const step of c.way ?? []) assert.ok(Object.hasOwn(c.awards, step), `${step} is a step of the way and no award`);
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
  const said = [], went = [], yard = { setDoor() {}, knock() {}, update() {}, granny: { at: { x: -.4, y: 1.6, z: 4.2 }, has() {}, here() {}, offer() {}, give() {} }, guard: { scold() {} } };
  const p = { saved: 3, seats: 12, bar: .2 }, shown = [], { places } = save.course('campus'), was = places.yard; places.yard = { pack: true };   /* with his bag: without it, test/bag.test.js */
  const game = { mem: {}, keep() {}, goal() {}, scene: id => said.push([id]), hero: { x: 0, y: 0, z: 0, bag() {} }, say: (l, o) => said.push([l, o]), sound() {}, resume: c => went.push(c), travel: (to, o) => went.push(to, o.with), fetch() {}, audio: { near() {} }, ui: { saying: false }, about: null, progress: () => p };
  const place = live(game, { ...yard, setDesks: s => shown.push(s), setBar: b => shown.push(b) });
  for (const s of place.spots) {
    assert.ok(s.id && s.verb && s.title && Number.isFinite(s.x + s.z), s.id);
    said.length = went.length = 0; s.do();
    if (s.id === 'k25') assert.deepEqual(went, ['k25']);
    else if (s.id === 'hall') { assert.ok(!s.when(), 'the door of the amphitheatre is there only when the lecture is over'); assert.deepEqual(went, ['k25/hall', { door: 'up', exam: true }]); }
    else assert.ok(said.length === 1 && [said[0][0]].flat().length && [said[0][0]].flat().every(l => (l.text ?? l).trim().length > 1), `${s.id} has something to say`);   /* a paper on a door needs one sentence */
  }
  assert.equal(place.spawn(null), SPAWN);
  for (const d of DOORS) { const s = place.spawn(`${d.id}/somewhere`); near(Math.hypot(s.x - d.x, s.z - d.z), 3); assert.ok(Math.abs(s.x) < 15 && Math.abs(s.z) < 12, `${d.id} opens to the yard`); }
  const k25 = DOORS.find(d => d.id === 'k25');
  /* The first picture out of a door looks along the yard, and not down from the wall. */
  for (const d of DOORS.filter(d => d.open)) {
    const s = place.spawn(d.id), c = follow(s.yaw); track(c, world, { ...s, y: 0, moving: false }, 0, true);
    near(c.tilt, c.pitch); assert.ok(c.reach > 2.7, `${d.id}: the camera has ${c.reach.toFixed(1)} m`);
  }
  went.length = 0;
  place.update(.016, 0, { x: 0, y: 0, z: 0 }); assert.deepEqual([went.length, shown], [0, [.2]], 'the tube over the door fills, and the old pile is left alone');
  place.update(.016, 0, { x: 0, y: 0, z: 0 }); assert.equal(shown.length, 1, 'and only when something changed');
  place.update(.016, 0, { x: k25.x, y: 0, z: k25.z - .5 }); assert.deepEqual(went, ['k25']);
  said.length = 0; place.on.insist({ barrier: 'nobody' }); place.on.insist({ barrier: 'van' }); assert.equal(said.length, 2);
  places.yard = was;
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

test('a frame can lean towards what lies under his feet, and lets go of it again', () => {
  const c = follow(0), at = { x: who.x + 6, z: who.z - 4 };
  reframe(c, { pitch: .9, reach: 9, about: { ...at, k: .5 } }); track(c, empty, who, 1 / 60, true);
  near(c.tx, who.x + 3); near(c.tz, who.z - 2);
  reframe(c, null); track(c, empty, who, 1 / 60, true); near(c.tx, who.x); near(c.tz, who.z);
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

test('the face of whoever is filmed is free: the camera goes round, and where that is not enough the player is left out', () => {
  const to = {}, film = (apart, more = {}, w = empty) => { const man = { x: 0, y: 0, z: 0, yaw: Math.PI / 2, tall: 1.7, ...more }, me = { x: apart, y: 0, z: 0, yaw: -Math.PI / 2 }; const shot = portrait(w, man, me, { dist: 3 }, -Math.PI / 2, 1); shot(to); return { me, shot, turned: Math.abs(Math.atan2(Math.sin(to.yaw + Math.PI / 2), Math.cos(to.yaw + Math.PI / 2))) }; };
  assert.ok(film(1.4).turned < .81 && !to.alone, 'over the shoulder where there is room');
  assert.ok(film(1.25).turned > 1 && !to.alone, 'closer, further to the side');
  const { me, shot } = film(.7); assert.ok(to.alone, 'beak to nose there is no such side');
  me.x = 1.8; shot(to); assert.ok(!to.alone, 'and he comes back when he steps away');
  /* Whoever begins to talk from so near takes a step back until they stand APART, and turns round if he looks elsewhere. The lens has chosen its place before that, and it has to be one
     where both are seen then: on every screen, from whichever side it comes, and whoever is filmed. */
  for (const tall of [1.5, 1.7, 1.86]) for (const o of [{}, { dist: 3, height: 1.4 * tall / 1.7, side: .6 }]) for (const w of [1, 2, 2.4, 3.85]) for (const from of [-2, -1, 0, 1, 2]) for (const off of [0, .6, -.6, -1.1, 1.6, -2.6]) {
    const man = { x: 0, y: 0, z: 0, yaw: Math.PI / 2 + off, tall }, me = { x: .7, y: 0, z: 0, yaw: -Math.PI / 2 }, shot = portrait(empty, man, me, o, from, w);
    for (let k = 0; k < 21; k++) { me.x = .7 + (APART - NEARLY - .7) * k / 20; if (Math.abs(off) > ASKEW) man.yaw = Math.PI / 2 + off * (1 - k / 20); shot(to); }
    assert.ok(!to.alone, `${tall} m tall, turned away by ${off}, ${w} times as far, the lens came from ${from}`);
  }
  film(.7, { tall: 2.4 }); assert.ok(!to.alone, 'nobody hides the face of a giant');
  /* Somebody tiny is filmed from close by, and stands well inside the picture on any screen. */
  const mouse = { x: 0, y: 0, z: 0, yaw: Math.PI / 2, tall: .2 }; portrait(empty, mouse, { x: 1.2, y: 0, z: 0, yaw: -Math.PI / 2 }, {}, -Math.PI / 2, 2.1)(to);
  near(to.reach, .6); assert.ok(Math.hypot(to.x, to.z) < .1);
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

/* The first minute of the game (docs/places/coast.md, 6.0): granny sits near the start and calls nobody, the goal line says where to go, she
   tells what has happened and hands the bag over. Whoever walks past her to the class without it: test/bag.test.js. */
test('granny tells it, hands the bag over, says where to go, and still sits there when he comes back', async () => {
  const said = [], went = [], bags = [], seen = [], goals = [], granny = { at: { x: -.4, y: 1.6, z: 4.2 }, has: yes => seen.push(['has', yes]), here: yes => seen.push(['here', yes]), offer: yes => seen.push(['offer', yes]), giving: false, busy: false, give(to, done) { seen.push(['give']); done(); } };
  const now = { saved: 0, seats: 12, bar: 0 }, mem = save.course('campus').places.yard = {}, rest = () => new Promise(r => setTimeout(r));
  const game = { mem, keep() {}, hero: { x: 0, y: 0, z: 3, bag: yes => bags.push(yes) }, say: l => said.push(l), scene: async (id, f) => { await f({ say: async (who, text) => { assert.ok(who === granny || who === null); said.push(who ? text : { me: text }); } }); }, goal: (t, o) => { if (t !== goals.at(-1)?.[0]) goals.push([t, o.at]); }, sound() {}, shake() {}, label: () => ({ remove() {} }), resume: c => went.push(c), fetch() {}, audio: { near() {} }, ui: { saying: false }, mode: 'play', progress: () => now };
  const yard = { granny, setDoor() {}, setDesks() {}, setBar() {}, knock() {}, update() {}, guard: { scold() {} } }, k25 = DOORS.find(d => d.id === 'k25');
  const place = live(game, yard), door = place.spots.find(s => s.id === 'k25'), talk = place.spots.find(s => s.id === 'granny'), who = { x: -4.6, y: 0, z: 1.4 }, run = secs => { for (let t = 0; t < secs; t += .05) place.update(.05, 0, who); };
  place.start(null); run(60);
  assert.deepEqual([said, bags, seen], [[], [], [['here', true], ['has', true], ['offer', false]]], 'nothing begins by itself, however long the player looks around');
  assert.ok(!door.when || door.when(), 'and E at the door does something for whoever does not talk to her');
  assert.deepEqual(goals.map(g => g[0]), [GRANNY.goals.talk], 'the goal says where to go, from the first moment'); assert.ok(Math.hypot(goals[0][1].x - granny.at.x, goals[0][1].z - granny.at.z) < .1 && goals[0][1].y > granny.at.y, 'and its arrow stands over her');
  assert.ok(talk.when() && talk.verb() === GRANNY.verb && Math.hypot(talk.x - granny.at.x, talk.z - granny.at.z) < .1, 'she is talked to where she sits');
  game.hero.x = 20; talk.do(); await rest(); assert.deepEqual([said, mem.told], [[], undefined], 'whoever has walked off is not told anything behind his back');
  game.hero.x = 0; talk.do(); await rest(); run(.1);
  assert.deepEqual([said, bags, seen.at(-1), goals.at(-1)[0], talk.verb()], [GRANNY.first, [], ['offer', true], GRANNY.goals.bag, GRANNY.bag.verb], 'she tells it, and then she holds the bag out');
  said.length = 0; talk.do(); await rest(); run(.1);
  assert.deepEqual([said, bags, seen.at(-1), mem.pack, mem.sent], [GRANNY.then, [true], ['give'], true, true], 'it is taken with E, and she says that she will be on the hill');
  assert.deepEqual([goals.at(-1)[0], goals.at(-1)[1].x], [GRANNY.goals.door, k25.x], 'with the bag the goal is the door of Κ25');
  for (const line of [...GRANNY.turns, GRANNY.turns.at(-1)]) { talk.do(); await rest(); assert.equal(said.at(-1), line); }
  for (const l of [...GRANNY.first, ...GRANNY.then, ...GRANNY.turns]) assert.ok((l.me ?? l).split(' ').length <= 12, l.me ?? l);
  for (const list of [GRANNY.first, GRANNY.then]) assert.ok(list.map(l => l.me ?? l).join(' ').split(' ').length <= 45, 'no more than 45 words before he does something');
  door.do(); assert.deepEqual(went, ['k25']);
  /* An old progress says that she has gone. She has not: she never leaves the yard, and she knows what he has done in the other country. */
  mem.gone = true; place.start('k25'); run(1);
  assert.ok(talk.when() && seen.slice(-3).some(([w, yes]) => w === 'here' && yes)); assert.equal(goals.at(-1)[0], GRANNY.goals.door);
  const { places } = save.course('k25'), next = async () => { talk.do(); await rest(); return said.at(-1); };
  places['k25/coast'] = { seen: true }; places['k25/land'] = { lit: { lighthouse: true } };
  assert.deepEqual([await next(), await next(), await next(), await next()], [GRANNY.woke.told.at(-1), GRANNY.did.lighthouse, GRANNY.back, GRANNY.back], 'how she can be here and there, then what is new, once, and then how he gets back');
  assert.ok(GRANNY.woke.told.every(l => said.some(s => (s.me ?? s) === (l.me ?? l))), 'all of it, the first time');
  places['k25/land'].lit = { tolls: true, train: true }; assert.deepEqual([await next(), await next(), await next()], [GRANNY.did.tolls, GRANNY.did.train, GRANNY.back], 'each thing once, in the order of the road, and not a word of the scarf');
  /* Whoever had walked past her in the yard has never heard of the hill from her, and has his bag from the village. */
  for (const k of ['told', 'sent', 'woke', 'heard']) delete mem[k]; said.length = 0; assert.equal(await next(), GRANNY.woke.new.at(-1)); assert.ok(!said.some(l => GRANNY.first.includes(l)), 'nobody has forgotten his bag who has it on his back');
  for (const l of [...Object.values(GRANNY.did), GRANNY.back, ...Object.values(GRANNY.woke).flat()]) assert.ok((l.me ?? l).split(' ').length <= 14, l.me ?? l);
  delete places['k25/coast']; delete places['k25/land'];
});

/* The end of the story (docs/world.md, «Το τέλος»; docs/places/hall.md, 7). */
test('after the lecture granny gives him the scarf, then he goes to the exam by the door before the arcade, and then she wants to hear', async () => {
  const said = [], goals = [], opened = [], mem = save.course('campus').places.yard = { told: true, pack: true }, c = save.course('k25'), rest = () => new Promise(r => setTimeout(r)), held = [];
  const granny = { at: { x: -.4, y: 1.6, z: 4.2 }, has() {}, here() {}, offer() {}, give() {} }, needles = { stripes: n => { held.stripes = n; }, away: yes => { held.away = yes; }, offer: yes => { held.offer = yes; }, give(to, done) { done(); }, update() {} };
  const piles = [], game = { mem, keep() {}, hero: { x: 0, y: 0, z: 3, bag() {} }, say() {}, scene: async (id, f) => { await f({ say: async (who, text) => { said.push(text); } }); }, goal: (t, o) => goals.push([t, o]), sound() {}, fetch() {}, resume() {}, audio: { near() {} }, ui: { saying: false }, progress: () => ({ saved: 11, seats: 12, bar: .9 }) };
  const yard = { granny, setDoor() {}, setDesks: s => piles.push(s), setBar() {}, knock() {}, update() {}, guard: { scold() {} } }, doors = { group: { visible: true }, open: yes => opened.push(yes) }, place = live(game, yard, { needles, doors });
  const talk = place.spots.find(s => s.id === 'granny'), exam = place.spots.find(s => s.id === 'hall'), run = () => { place.update(.05, 0, { x: 0, y: 0, z: 0 }); return goals.at(-1); }, next = async () => { talk.do(); await rest(); return said.at(-1); };
  c.places['k25/land'] = { lit: { tolls: true, train: true } }; c.places['k25/coast'] = { seen: true };
  place.start(); assert.deepEqual([held.stripes, held.away, doors.group.visible], [2, false, false], 'a stripe for each region that is done, and no new door on the wall'); assert.equal(run()[0], GRANNY.goals.door);
  c.awards.sunset = 1; place.start(); assert.equal(run()[0], GRANNY.end.goals.board, 'the professor waits first'); assert.deepEqual(piles, [], 'the old pile never changes'); assert.equal(await next(), GRANNY.end.wait[0]); assert.ok(!exam.when()); assert.equal(held.stripes, 3, 'the tower has its stripe');
  c.places.k25 = { answered: true }; place.start();
  assert.deepEqual([run()[0], held.away, doors.group.visible, exam.when(), opened], [GRANNY.end.goals.talk, true, true, true, []], 'the door of the amphitheatre is there, and the court behind the pile stays shut');
  assert.equal(await next(), GRANNY.end.first.at(-1)); assert.deepEqual([held.offer, talk.verb(), talk.title(), run()[0], !!mem.scarf], [true, 'Πάρε', 'Κασκόλ', GRANNY.end.goals.scarf, false]);
  talk.do(); await rest(); assert.ok(mem.scarf, 'it is his, and it is remembered'); assert.equal(talk.verb(), GRANNY.verb);
  const [text, { at }] = run(); assert.equal(text, GRANNY.end.goals.hall); assert.ok(Math.abs(at.x - exam.x) < .01);
  c.places['k25/hall'] = { ended: true }; c.awards.passed = 1; assert.equal(run()[0], GRANNY.end.goals.back); mem.examTold = true; assert.equal(run()[0], GRANNY.end.goals.free); assert.ok(GRANNY.end.after.includes(await next()));
  const lines = [...GRANNY.end.wait, ...GRANNY.end.first, ...GRANNY.end.turns, GRANNY.end.asks, GRANNY.end.passed, GRANNY.end.warm, ...GRANNY.end.after];
  for (const l of lines) assert.ok(l.split(' ').length <= 14 && !/όνειρ/i.test(l), l);
  /* out of the hall by the door before the arcade, whichever he took inside: with room behind him for the camera, and not in anything */
  for (const [how, x] of [[{ door: 'down' }, 13.3], [undefined, 13.3]]) {
    const s = place.spawn('k25/hall', how), f = follow(s.yaw), w = worldAt(12);
    assert.ok(Math.abs(s.x - x) < 1.5 && s.z < 11); track(f, w, { ...s, y: 0, moving: false }, 0, true); assert.ok(f.reach > 2.7, `${x}: ${f.reach}`);
    assert.deepEqual(w.solids.filter(q => q.y1 > .5 && q.y0 < 1 && s.x > q.x0 - .3 && s.x < q.x1 + .3 && s.z > q.z0 - .3 && s.z < q.z1 + .3).map(q => q.tag), []);
  }
  delete c.awards.sunset; delete c.awards.passed; for (const k of Object.keys(c.places)) delete c.places[k]; save.course('campus').places.yard = {};
});

test('the door of a course that is lived asleep always leads to its classroom, and whoever leaves for it from the other country wakes up', () => {
  assert.equal(entrance('k25', 'k25/coast'), 'k25'); assert.equal(entrance('k25', null), 'k25');
  assert.equal(resumeAt('k25', 'k25/coast'), 'k25/coast', 'and the chair in it leads to where he was');
  assert.equal(resumeAt('k25', 'k25'), 'k25', 'the classroom itself is never where he was');
  assert.ok(!wakes('k25/hall', 'yard') && PLACES['k25/hall'].inner, 'in the amphitheatre he is awake, and the course never goes on from there');
  assert.ok(wakes('k25/coast', 'k25')); assert.ok(!wakes('k25', 'yard')); assert.ok(!wakes('k25/coast', 'yard')); assert.ok(!wakes('yard', 'k25'));
});
