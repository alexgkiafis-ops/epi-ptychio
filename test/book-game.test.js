/* The book of the course in the game: who gives it, the door that waits for it, what the notebook says of it, and which page belongs to which station.
   How it opens over the picture and comes back is played in a browser (src/book/ingame.js says how). */
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import { fence, fenced } from '../src/book/fence.js';
import { SAYS, counts, hasTheBook, mine, openAt, tellPage } from '../src/book/ingame.js';
import { BY_ITSELF, STATIONS, page } from '../src/book/stations.js';
import { GRANNY } from '../src/content/talk.js';
import { PLACES } from '../src/game/places.js';
import { save } from '../src/game/save.js';
import { books } from '../src/ui/sheet.js';
import { DOORS, world } from '../src/world/layout.js';
import { body, move } from '../src/engine/physics.js';
import { live } from '../src/world/spots.js';

const read = file => readFileSync(new URL(`../${file}`, import.meta.url), 'utf8'), K25 = DOORS.find(d => d.id === 'k25');
const campus = save.course('campus').places, k25 = save.course('k25').places;

test('every station leads to a chapter that the book has or is going to have', () => {
  const planned = read('src/courses/k25/book/contents.txt').split('\n').map(l => l.split(' | ')[0].trim()).filter(Boolean);
  for (const [station, file] of Object.entries(STATIONS)) {
    const [name, section] = file.split('#');
    assert.ok(planned.includes(name), `${station}: there is no chapter ${name}`);
    assert.equal(page(station), name.replace(/^\d+-/, '') + (section ? `#${section}` : ''));
  }
  assert.deepEqual([page('coast/gate'), page('plain/tasos-sheet'), page('nowhere'), page(), page(null), page('constructor')], ['automata', 'pumping', '', '', '', '']);
  for (const [spot, station] of Object.entries(BY_ITSELF)) {
    assert.ok(Object.hasOwn(STATIONS, station), station);
    const [, course, place, name] = /^(\w+)\/(\w+)\/([\w-]+)$/.exec(spot); assert.ok(Object.hasOwn(PLACES, `${course}/${place}`), spot);
    const files = readdirSync(new URL(`../src/courses/${course}/${place}/`, import.meta.url)).filter(f => f.endsWith('.js'));
    assert.ok(files.some(f => new RegExp(`\\.won\\([^\\n]*spot: '${name}'`).test(read(`src/courses/${course}/${place}/${f}`))), `${spot}: nobody wins anything there any more`);
  }
});

test('whoever has the bag has the book, and nobody else', () => {
  campus.yard = {}; assert.deepEqual([hasTheBook(), mine()], [false, null]);
  const game = { mode: 'play', ui: { saying: false, asking: false }, pause() { throw Error('nothing opens'); } };
  assert.equal(openAt(game), false); assert.equal(tellPage(game, 'coast/gate'), undefined);
  campus.yard = { pack: true }; assert.equal(hasTheBook(), true);
  /* Not while somebody speaks, asks or plays a scene, and not on the start screen or behind the doors. */
  for (const o of [{ ui: { saying: true } }, { ui: { asking: true } }, { mode: 'scene' }, { mode: 'title' }, { mode: 'travel' }]) assert.equal(openAt({ ...game, ...o }), false, JSON.stringify(o));
  campus.yard = {};
});

/* ---------- The door ---------- */
/** The yard without a picture: what he hears, where he goes, and how far the door is open. */
function yard() {
  const said = [], went = [], goals = [], game = {
    mem: campus.yard ??= {}, time: 0, mode: 'play', about: null, keep() {}, fetch() {}, sound() {}, scene() {}, hero: { x: 0, y: 0, z: 0, bag() {} }, audio: { near() {} }, ui: { saying: false }, progress: () => ({ bar: 0 }),
    say(l, o) { said.push(l.text ?? l); game.about = o?.about ?? null; }, goal: (text, o) => goals.push({ text, ...o }), resume: to => went.push(to)
  };
  const at = { x: -.4, y: 1.6, z: 4.2 }, doors = { k25: 0 }, place = live(game, { world, setDoor: (id, v) => { doors[id] = v; }, knock() {}, update() {}, guard: { scold() {} }, granny: { at, here() {}, has() {}, offer() {}, give(to, done) { done(); } } });
  const near = secs => { for (let t = 0; t < secs; t += .05) place.update(.05, t, { x: K25.x, y: 0, z: K25.z + 1.2 }); };
  /** He walks at the door for two seconds. → how far north he comes */
  const push = () => { const b = body(K25.x, 0, K25.z + 1.6); for (let i = 0; i < 120; i++) { b.vz = -4; b.vy = 0; move(world, b, 1 / 60, 20); } return b.z; };
  place.start(null);
  return { game, place, said, went, goals, doors, near, push, at, door: place.spots.find(s => s.id === 'k25') };
}

test('at the door of Κ25 without the bag: it stays shut and is solid, he thinks one line, and the goal and its arrow show grandma', () => {
  campus.yard = {}; delete k25['k25/coast'];
  const y = yard(); y.near(1.5);
  assert.equal(y.doors.k25, 0, 'it does not open by itself');
  assert.ok(y.push() > K25.z, 'nobody walks through it');
  y.door.do(); assert.deepEqual([y.went, y.said], [[], [GRANNY.without]], 'E');
  y.game.ui.saying = true; y.place.on.insist({ barrier: 'k25' }); assert.equal(y.said.length, 1, 'who leans on it while that is still said does not hear it twice');
  y.game.ui.saying = false; y.place.on.insist({ barrier: 'k25' }); assert.deepEqual([y.went, y.said.length], [[], 2]);
  y.place.update(.05, 0, { x: K25.x, y: 0, z: K25.z - .6 }); assert.deepEqual([y.went, y.said.length], [[], 2], 'nor from inside the frame');
  const goal = y.goals.at(-1); assert.equal(goal.text, GRANNY.goals.talk); assert.ok(Math.hypot(goal.at.x - y.at.x, goal.at.z - y.at.z) < .1);
  y.game.mem.told = true; y.near(.1); assert.equal(y.goals.at(-1).text, GRANNY.goals.bag); assert.ok(Math.hypot(y.goals.at(-1).at.x - y.at.x, y.goals.at(-1).at.z - y.at.z) < .1);
  y.door.do(); assert.equal(y.said.at(-1), GRANNY.without, 'the same when she holds it out already');
  assert.ok(GRANNY.without.split(' ').length <= 14); assert.match(GRANNY.without, /γιαγιά, δίπλα στα δέντρα/);
  /* He takes it: the door is a door again, at once. */
  campus.yard.pack = true; y.near(1.5); assert.ok(y.doors.k25 > .9, `open: ${y.doors.k25.toFixed(2)}`); assert.ok(y.push() < K25.z - .3, 'and one walks in');
  y.door.do(); assert.deepEqual(y.went, ['k25']); assert.ok(!world.solids.some(s => s.barrier === 'k25'), 'nothing of it is left in the way');
  assert.equal(y.goals.at(-1).text, GRANNY.goals.door);
  campus.yard = {};
});

test('an older save: with the bag he walks in, and without it he does too if he has been in the village, where she gives it to him', () => {
  for (const [mem, been] of [[{ pack: true }, false], [{ pack: true }, true], [{}, true]]) {
    campus.yard = mem; if (been) k25['k25/coast'] = { seen: true }; else delete k25['k25/coast'];
    const y = yard(), what = `${JSON.stringify(mem)}, ${been ? 'has been there' : 'has not'}`; y.near(1.5);
    assert.ok(y.doors.k25 > .9 && y.push() < K25.z - .3, what); y.door.do(); assert.deepEqual([y.went, y.said], [['k25'], []], what);
  }
  campus.yard = {}; delete k25['k25/coast'];
});

test('grandma says that the book is in the bag, in plain words', () => {
  assert.match(GRANNY.first.at(-1), /το βιβλίο του μαθήματος/);
  for (const l of GRANNY.first) assert.ok(l.split(' ').length <= 14, l);
});

/* ---------- The rules of the game stay outside the book ---------- */
test('every rule of the game ends where the book begins: at the end of each selector, before ::before, and nothing else about it changes', () => {
  const out = ':not(:where(.vivlio-desk *))';
  for (const [rule, want] of [['.title', '.title@'], ['kbd, #ui .go', 'kbd@, #ui .go@'], ['.note::before', '.note@::before'], ['.a:hover, .b:is(.c, .d):after', '.a:hover@, .b:is(.c, .d)@:after'], ['.x:first-child', '.x:first-child@'],
    ['#ui [data-a="x,y"] *', '#ui [data-a="x,y"] *@'], ['.row input:focus-visible::-webkit-slider-thumb', '.row input:focus-visible@::-webkit-slider-thumb'], [':where([data-hands=keys]) .go:hover .face', ':where([data-hands=keys]) .go:hover .face@']]) assert.equal(fenced(rule), want.replaceAll('@', out));
  /* A page with one sheet of each, and one that belongs to somebody else. */
  const rule = selectorText => ({ selectorText }), game = [rule('.title'), { cssRules: [rule('.ask')] }, { cssText: '@font-face' }], book = [rule('.vivlio .title'), rule('.vivlio-desk')], was = globalThis.document, warn = console.warn; let told = 0;
  globalThis.document = { styleSheets: [{ cssRules: game }, { cssRules: book }, { href: 'https://elsewhere/x.css', get cssRules() { throw Error('SecurityError'); } }] }; console.warn = () => { told++; };
  try { fence(); fence(); } finally { globalThis.document = was; console.warn = warn; }
  assert.deepEqual([game[0].selectorText, game[1].cssRules[0].selectorText, ...book.map(r => r.selectorText), told], [`.title${out}`, `.ask${out}`, '.vivlio .title', '.vivlio-desk', 1], 'once, and not the rules of the book');
});

/* ---------- What the notebook says of it ---------- */
const chapter = (id, number, sections, problems, lived = '') => ({ id, number, short: `Κεφάλαιο ${id}`, sections: sections.map(s => ({ id: s, title: `Ενότητα ${s}` })), problems: problems.map(([id, kind]) => ({ id, kind })), lived });
const LIST = [chapter('words', 3, ['a', 'b'], [['p1', 'problem'], ['t1', 'try']], 'word'), chapter('automata', 8, ['run', 'table'], [['p1', 'problem'], ['p2', 'problem']], 'dfa-run'), chapter('states', 9, ['how'], [])];
const kept = (at, got = {}, ok = {}) => ({ at: () => at, read: id => new Set(got[id] ?? []), solved: (id, p) => ok[`${id}/${p}`] ?? 0 });

test('the numbers: a chapter is read when all of it is, a problem solved when he did it himself, and the short questions are none', () => {
  assert.deepEqual(counts(LIST, kept(''), () => false), { at: null, chapters: 3, read: 0, problems: 3, solved: 0, lived: 0 });
  const some = counts(LIST, kept('automata#table', { words: ['a', 'b'], automata: ['run'] }, { 'words/p1': 2, 'words/t1': 2, 'automata/p1': 1, 'automata/p2': 2 }), s => s === 'dfa-run');
  assert.deepEqual(some, { at: { chapter: '8 · Κεφάλαιο automata', section: 'Ενότητα table' }, chapters: 3, read: 1, problems: 3, solved: 2, lived: 1 });
  assert.equal(counts(LIST, kept('gone#a'), () => false).at, null, 'a chapter that is not there any more'); assert.equal(counts(LIST, kept('states#gone'), () => false).at.section, '');
  assert.equal(counts([], kept('words#a'), () => true).chapters, 0);
});

test('on top of «Βιβλία» lies the book, large, and under it the volumes he has found', () => {
  const shelf = [{ id: 'words', title: 'Λέξεις και γλώσσες', about: 'Γράμματα στη σειρά', fresh: true }], own = { at: { chapter: '8 · Αυτόματα', section: 'Ο πίνακας' }, chapters: 36, read: 3, problems: 120, solved: 5, lived: 2 };
  const both = books(shelf, own), count = (s, t) => s.split(t).length - 1;
  assert.ok(both.indexOf('data-vivlio') < both.indexOf('data-read="words"') && both.indexOf('data-vivlio') > 0); assert.match(both, /class="shelf small"/);
  for (const t of ['Θεωρία Υπολογισμού', 'Συνέχισε από:', '8 · Αυτόματα', 'Ο πίνακας', '<b>3</b> από 36', '<b>5</b> από 120', '<b>2</b>']) assert.ok(both.includes(t), t);
  const fresh = books([], { ...own, at: null, read: 0, solved: 0, lived: 0 }); assert.match(fresh, /Άρχισε/); assert.ok(!/Συνέχισε|Άδειο ράφι/.test(fresh)); assert.equal(count(fresh, 'data-read'), 1);
  const early = books([], { at: { chapter: '', section: '' }, waits: true }); assert.match(early, /Συνέχισε<\/b>/); assert.ok(!/undefined|από/.test(early), 'before the list of the chapters has come');
  assert.ok(!/κλειδ|ξεκλείδ/i.test(both + fresh), 'nothing is locked, and nothing says so');
  /* Without the bag it is as it always was. */
  assert.equal(books(shelf), books(shelf, null)); assert.match(books(shelf), /<ul class="shelf"><li>/); assert.match(books([]), /Άδειο ράφι/);
  assert.ok(!books(shelf, { ...own, at: { chapter: '<img src=x>', section: '' } }).includes('<img'));
});

test('every word of it stands in the script', () => {
  const doc = read('docs/script.md');
  const face = [...`${read('src/ui/ui.js').match(/<a class="read"[^]*?<\/a>/)[0]}${read('src/ui/ui.js').match(/<button class="tome"[^]*?<\/button>/)[0]}`.matchAll(/>([^<>]*[α-ω][^<>]*)</g)].map(m => m[1]);
  const card = [...books([], { at: null, chapters: 1, read: 0, problems: 1, solved: 0, lived: 0 }).matchAll(/>([^<>]*[α-ω]{4}[^<>]*)</g)].map(m => m[1]);
  assert.ok(face.length === 3 && card.length === 7, `${face.length}, ${card.length}`);
  for (const t of [SAYS.title, SAYS.page, ...SAYS.got, ...SAYS.there, ...face, ...card]) { assert.ok(doc.includes(t), `not in docs/script.md: ${t}`); assert.ok(t.split(' ').length <= 14, t); }
});
