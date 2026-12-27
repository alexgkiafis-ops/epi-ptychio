/* The book of the course in the game: who gives it (the door that waits for it: test/bag.test.js), what the notebook says of it, which page belongs to which station, and what
   holds for the open book that the pigeon takes out (src/book/held.js). How that looks, turns and comes back is played in a browser: tools/play/book.mjs. */
import test from 'node:test';
import assert from 'node:assert/strict';
import { mkdtempSync, readFileSync, readdirSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { SAYS, counts, hasTheBook, mine, openAt, tellPage } from '../src/book/ingame.js';
import { keep, parse } from '../src/book/keep.js';
import { BY_ITSELF, STATIONS, around, page } from '../src/book/stations.js';
import { GRANNY } from '../src/content/talk.js';
import { PLACES } from '../src/game/places.js';
import { save } from '../src/game/save.js';
import { books } from '../src/ui/sheet.js';
import { book } from '../tools/book/vite.mjs';

const read = file => readFileSync(new URL(`../${file}`, import.meta.url), 'utf8');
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
  const game = { mode: 'play', ui: { saying: false, asking: false }, read() { throw Error('nothing opens'); }, pause() { throw Error('the menu comes'); } };
  assert.equal(openAt(game), false); assert.equal(tellPage(game, 'coast/gate'), undefined);
  save.course('k25').at = 'k25/coast'; assert.equal(hasTheBook(), true, 'also in a save of the days when one could walk past grandma'); save.course('k25').at = null; assert.equal(hasTheBook(), false);
  campus.yard = { pack: true }; assert.equal(hasTheBook(), true);
  /* Between two places and before the game has begun it stays shut. While somebody speaks or a scene plays it opens too: game.read() holds the game still, and the menu never comes for it (game.pause()). */
  for (const o of [{ mode: 'title' }, { mode: 'travel' }]) assert.equal(openAt({ ...game, ...o }), false, JSON.stringify(o));
  for (const o of [{ ui: { saying: true } }, { ui: { asking: true } }, { mode: 'scene' }, { mode: 'menu' }]) assert.throws(() => openAt({ ...game, name: 'yard', ...o }), /nothing opens/, JSON.stringify(o));
  campus.yard = {};
});

test('B opens it at what he has before him, the first time there, and after that where he was reading', () => {
  assert.deepEqual([page(around('yard')), page(around('k25')), page(around('k25/coast', null)), page(around('k25/coast', 'turnstile')), page(around('k25/coast', 'tolls')), page(around('bench'))], ['exam', 'automata', 'automata', 'automata', 'states', '']);
  for (const place of Object.keys(PLACES)) assert.ok(!around(place) || Object.hasOwn(STATIONS, around(place)), place);
  for (const [name, { area }] of Object.entries({ 'k25/coast': { area: ['turnstile', 'light', 'tolls', null] }, 'k25/plain': { area: ['road', 'entry', 'wire', 'exit', 'switch', 'silo', 'leave', null] } })) for (const a of area) assert.ok(Object.hasOwn(STATIONS, around(name, a)), `${name}/${a}`);
  assert.deepEqual(['entry', 'wire', 'exit', 'switch', 'silo'].map(a => page(around('k25/plain', a))), ['states', 'expressions', 'rewiring', 'closure', 'nonregular'], 'in the plain it opens at what he is doing');
  keep.come('coast/gate'); assert.equal(keep.from(), 'coast/gate'); assert.equal(k25 && save.course('k25').book.from, 'coast/gate'); delete save.course('k25').book.from;
  assert.equal(keep.card(), false); keep.carded(); assert.equal(keep.card(), true, 'the card comes once'); delete save.course('k25').book.card;
});

/* The user, 25/12/2026: «lets not have "Το βιβλίο όλη η ύλη" button in the menu, I really only want them to be able to open it inside the game only». */
test('nothing on the start screen leads to the book, and what each key does names it only once he has it', () => {
  const ui = read('src/ui/ui.js'), title = /<section class="title"[\s\S]*?<\/section>/.exec(ui)[0]; assert.doesNotMatch(title, /vivlio|βιβλί/i); assert.match(ui, /class="tome" data-vivlio hidden/);
  assert.doesNotMatch(read('src/main.js'), /KeyB' && state === 'title'/); assert.doesNotMatch(read('index.html') + read('src/ui/bookcard.css'), /href="[^"]*vivlio|\.read\b/);
  const rows = read('src/ui/keys.js').split('\n').filter(l => /<li/.test(l) && />Το βιβλίο</.test(l)); assert.equal(rows.length, 2); for (const l of rows) assert.match(l, /<li class="own">/);
  assert.match(read('src/ui/bookcard.css'), /#ui:not\(\[data-tome\]\) \.keys \.own,#ui\[data-screen=title\] \.keys \.own\{display:none\}/);
});

test('the site has one door: every address the book had for a morning sends one on to the game', async () => {
  assert.doesNotMatch(read('vite.config.js'), /vivlio\/index\.html/);
  const out = mkdtempSync(join(tmpdir(), 'k25-site-')), plugin = book();
  try {
    plugin.configResolved({ command: 'build', root: out, build: { outDir: out } }); await plugin.closeBundle();
    const chapters = readdirSync(new URL('../src/courses/k25/book/', import.meta.url)).filter(f => /^\d+-.*\.md$/.test(f) && !f.startsWith('00')).map(f => f.replace(/^\d+-|\.md$/g, ''));
    for (const id of ['', ...chapters, 'lexiko', 'ola']) { const page = readFileSync(join(out, 'vivlio', id, 'index.html'), 'utf8'), home = id ? '../../' : '../'; assert.ok(page.includes(`content="0;url=${home}"`) && page.includes(`href="${home}"`), id); assert.ok(page.length < 1000, id); }
    assert.equal(readdirSync(join(out, 'vivlio')).length, chapters.length + 3);
  } finally { rmSync(out, { recursive: true, force: true }); }
});

test('grandma says that the book is in the bag, in plain words', () => {
  assert.match(GRANNY.first.at(-1), /το βιβλίο του μαθήματος/);
  for (const l of GRANNY.first) assert.ok(l.split(' ').length <= 14, l);
});

/* ---------- The open book that he holds ---------- */
test('nothing of the game comes into the open book and nothing of it goes out: it stands in a tree of its own', () => {
  const held = read('src/book/held.js'), css = read('src/book/held.css');
  assert.match(held, /attachShadow\(\{ mode: 'open' \}\)/); for (const f of ['basic', 'book', 'held']) assert.match(held, new RegExp(`from '\\./${f}\\.css\\?inline'`));
  assert.match(css, /:host\{all:initial;/); assert.doesNotMatch(css, /(^|[},\s])(:root|body|html)\b[^{}*]*\{/m, 'they match nothing in there');
  /* document.activeElement is the element round the book, wherever the focus is inside. */
  for (const f of readdirSync(new URL('../src/book/live/', import.meta.url))) assert.doesNotMatch(read(`src/book/live/${f}`), /document\.(activeElement|getElementById|querySelector)/, f);
  /* What was there before it is gone. */
  const all = ['src/book', 'src/ui'].flatMap(d => readdirSync(new URL(`../${d}/`, import.meta.url)).filter(f => /\.(js|css)$/.test(f)).map(f => read(`${d}/${f}`))).join('\n');
  for (const old of ['folio', 'vivlio-in', 'in-game', 'vivlio-desk', 'for-paper']) assert.ok(!all.includes(old), old);
});

test('its letters are 17 pixels, its zero is the zero of the game, and a leaf goes over only for whoever wants things to move', () => {
  const css = read('src/book/held.css'), held = read('src/book/held.js');
  assert.match(css, /\.vivlio\.text\{font:400 17px\/1\.48 Commissioner/); assert.match(css, /--display:Zero,Handjet,/);
  assert.match(held, /if \(!calm\.matches && detail\.step !== 'low'\) turnLeaf\(/); assert.match(held, /duration: 160, easing: 'ease-in'/); assert.match(held, /delay: 160, duration: 210, easing: 'ease-out'/);
});

test('only the open pages share the screen with the others, and only the count and chat are in front', () => {
  const css = read('src/ui/bookcard.css'), mates = read('src/ui/mates.css');
  for (const selector of ['#ui[data-lap]>:not(.held,.lap-skip,.hud)', '.hud>:not(.online,.chat,.labels,.mates)', '#ui[data-lap]:not([data-lap=open]) .hud']) {
    const rule = css.split(selector)[1]?.split('}')[0];
    assert.match(rule, /visibility:hidden/); assert.match(rule, /pointer-events:none/);
  }
  assert.match(css, /\[data-lap=open\] :is\(\.online,\.chat\)\{z-index:9\}/);
  assert.doesNotMatch(mates, /\[data-lap\] \.mate:not\(\.tag\)\{display:none\}/);
  assert.match(css, /\[data-lap=open\]\[data-hands=keys\] \.chat\{left:var\(--world,[^}]*width:min\(24rem,var\(--room,24rem\)\)/);
  assert.match(css, /\[data-lap=open\]\[data-hands=touch\] \.hud \.online\{top:var\(--t\);right:var\(--e\);pointer-events:auto/);
  assert.match(css, /\[data-lap=open\]\[data-hands=touch\] \.chat\{top:calc\(var\(--t\) \+ 50px\);left:var\(--world,var\(--l\)\)/);
  for (const text of ['μπήκε στο παιχνίδι', 'έφυγε', 'Σύρε για να κοιτάξεις γύρω', 'Αναζήτηση (F)', 'Η αναζήτηση είναι στο F']) assert.ok(read('docs/script.md').includes(text), text);
});

test('where he was is written down with the block the page begins with, and whoever only wants the chapter and the section still finds them', () => {
  assert.deepEqual(parse('automata#table/5'), { id: 'automata', at: 'table', spot: '5' });
  assert.deepEqual([parse('automata'), parse('automata#table'), parse('automata#/2'), parse(''), parse(null), parse('#lexiko/abc')], [{ id: 'automata', at: '', spot: '' }, { id: 'automata', at: 'table', spot: '' }, { id: 'automata', at: '', spot: '2' }, { id: '', at: '', spot: '' }, { id: '', at: '', spot: '' }, { id: 'lexiko', at: 'abc', spot: '' }]);
  assert.equal(parse('words#%CE%B1').at, 'α');
  assert.deepEqual(counts(LIST, kept('automata#table/5', {}, {}), () => false).at, { chapter: '8 · Κεφάλαιο automata', section: 'Ενότητα table' });
  assert.equal(counts(LIST, kept('automata#/2'), () => false).at.section, '');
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
  const face = [...read('src/ui/ui.js').match(/<button class="tome"[^]*?<\/button>/)[0].matchAll(/>([^<>]*[α-ω][^<>]*)</g)].map(m => m[1]);
  const card = [...books([], { at: null, chapters: 1, read: 0, problems: 1, solved: 0, lived: 0 }).matchAll(/>([^<>]*[α-ω]{4}[^<>]*)</g)].map(m => m[1]);
  assert.ok(face.length === 1 && card.length === 7, `${face.length}, ${card.length}`);
  /* What is written on the open book itself: its tabs, what stands below, the boxes that open, and what it says of a page. */
  const held = read('src/book/held.js'), list = name => [...held.match(new RegExp(`const ${name} = \\[[^\\n]*`))[0].matchAll(/'([^']*[α-ωά-ώ][^']*)'/g)].map(m => m[1]), own = [...list('labels'), ...list('topics'), 'Περιεχόμενα',
    ...['Κεφάλαια', 'Πίσω', 'Αναζήτηση', 'Κλείσε', 'Άρχισε το διάβασμα', 'Συνέχισε το διάβασμα', 'Σελιδοδείκτες', 'Πήγαινε στη σελίδα', 'Άνοιξε', 'Κεφάλαιο, ενότητα ή αριθμός σελίδας', 'Δοκίμασε μια πιο σύντομη λέξη.', 'Πίσω στην αρχή του κεφαλαίου', 'Προβλήματα', 'Ανοίγει…',
      'Το κεφάλαιο δεν ήρθε', 'Μάλλον φταίει το δίκτυο. Ξαναδοκίμασε.', 'Το έζησες.', 'Δεν το έχεις ζήσει ακόμα.', 'Βάλε σελιδοδείκτη', 'Βγάλε τον σελιδοδείκτη', 'Χάρτης του βιβλίου']], skip = 'Παράλειψη ›';
  assert.equal(list('labels').length + list('topics').length, 12); for (const t of own) assert.ok(held.includes(t), `not in held.js: ${t}`); assert.ok(read('src/book/ingame.js').includes(skip));
  for (const t of [SAYS.title, SAYS.page, SAYS.lost, ...SAYS.got, ...SAYS.there, ...face, ...card, ...own, skip]) { assert.ok(doc.includes(t), `not in docs/script.md: ${t}`); assert.ok(t.split(' ').length <= 14, t); }
});
