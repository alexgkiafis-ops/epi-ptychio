/* The book of the course in the game: who gives it (the door that waits for it: test/bag.test.js), what the notebook says of it, which page belongs to which station, and what
   holds for the open book that the pigeon takes out (src/ui/folio.js). How that looks, turns and comes back is played in a browser: tools/play/book.mjs. */
import test from 'node:test';
import assert from 'node:assert/strict';
import { mkdtempSync, readFileSync, readdirSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fence, fenced } from '../src/book/fence.js';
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
  for (const o of [{ ui: { saying: true } }, { ui: { asking: true } }, { mode: 'scene' }]) assert.throws(() => openAt({ ...game, name: 'yard', ...o }), /nothing opens/, JSON.stringify(o));
  campus.yard = {};
});

test('B opens it at what he has before him, the first time there, and after that where he was reading', () => {
  assert.deepEqual([page(around('yard')), page(around('k25')), page(around('k25/coast', null)), page(around('k25/coast', 'turnstile')), page(around('k25/coast', 'tolls')), page(around('bench'))], ['exam', 'automata', 'automata', 'automata', 'states', '']);
  for (const place of Object.keys(PLACES)) assert.ok(!around(place) || Object.hasOwn(STATIONS, around(place)), place);
  for (const [name, { area }] of Object.entries({ 'k25/coast': { area: ['turnstile', 'light', 'tolls', null] } })) for (const a of area) assert.ok(Object.hasOwn(STATIONS, around(name, a)), `${name}/${a}`);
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

/* ---------- The rules of the game stay outside the book ---------- */
test('every rule of the game ends where the pages of the book begin: at the end of each selector, before ::before, and nothing else about it changes', () => {
  const out = ':not(:where(.vivlio-in *))';
  for (const [rule, want] of [['.title', '.title@'], ['kbd, #ui .go', 'kbd@, #ui .go@'], ['.note::before', '.note@::before'], ['.a:hover, .b:is(.c, .d):after', '.a:hover@, .b:is(.c, .d)@:after'], ['.x:first-child', '.x:first-child@'],
    ['#ui [data-a="x,y"] *', '#ui [data-a="x,y"] *@'], ['.row input:focus-visible::-webkit-slider-thumb', '.row input:focus-visible@::-webkit-slider-thumb'], [':where([data-hands=keys]) .go:hover .face', ':where([data-hands=keys]) .go:hover .face@']]) assert.equal(fenced(rule), want.replaceAll('@', out));
  /* A page with one sheet of each, and one that belongs to somebody else. */
  const rule = selectorText => ({ selectorText }), game = [rule('.title'), { cssRules: [rule('.ask')] }, { cssText: '@font-face' }], book = [rule('.vivlio .title'), rule('.vivlio-in'), rule('#ui .folio-tabs button'), rule('.folio .folio-sheet')], was = globalThis.document, warn = console.warn; let told = 0;
  globalThis.document = { styleSheets: [{ cssRules: game }, { cssRules: book }, { href: 'https://elsewhere/x.css', get cssRules() { throw Error('SecurityError'); } }] }; console.warn = () => { told++; };
  try { fence(); fence(); } finally { globalThis.document = was; console.warn = warn; }
  assert.deepEqual([game[0].selectorText, game[1].cssRules[0].selectorText, ...book.map(r => r.selectorText), told], [`.title${out}`, `.ask${out}`, '.vivlio .title', '.vivlio-in', '#ui .folio-tabs button', '.folio .folio-sheet', 1], 'once, and neither the rules of the book nor those of the open book that holds it');
});

/* ---------- The open book that he holds ---------- */
/** The selectors of a style sheet, one for every rule, without what is in the braces and without the names of @-rules. */
const selectors = css => [...css.replace(/\/\*[^]*?\*\//g, '').replace(/@keyframes[^{]*\{(?:[^{}]*\{[^{}]*\})*[^{}]*\}/g, '').matchAll(/([^{}]+)\{/g)].map(m => m[1].trim()).filter(t => t && !t.startsWith('@'));

test('the open book is a thing of the game and not of one text: its rules are known by their name, so that the fence of the course book leaves them alone', () => {
  const folio = selectors(read('src/ui/folio.css')), leaf = /^(html\[data-leaf|::view-transition)/;
  assert.ok(folio.length > 80, `${folio.length}`);
  for (const all of folio) for (const one of all.split(/,(?![^(]*\))/)) assert.ok(one.includes('.folio') || leaf.test(one.trim()), `folio.css: ${one}`);
  for (const all of selectors(read('src/ui/reader.css'))) for (const one of all.split(/,(?![^(]*\))/)) assert.ok(one.includes('.reader'), `reader.css: ${one}`);
  /* The pages of the course book are fenced, the tabs and the cover are not: folio.js puts the fence round the leaves only. */
  assert.match(read('src/ui/folio.js'), /if \(kind === 'vivlio'\) leaves\.classList\.add\('vivlio-in'\)/);
  /* Nothing of the sheet on the dark desk, and of the reader that had the whole screen, is left. */
  const all = ['src/book', 'src/ui'].flatMap(d => readdirSync(new URL(`../${d}/`, import.meta.url)).filter(f => /\.(js|css)$/.test(f)).map(f => read(`${d}/${f}`))).join('\n');
  for (const old of ['vivlio-desk', 'tome-wait', 'to-game', 'left-off', "mode === 'game'", 'class="leaves']) assert.ok(!all.includes(old), old);
});

test('the letters of the open book are 17 pixels and more, a leaf goes over only for whoever wants things to move, and a weak computer gets its pages at once', () => {
  const css = read('src/ui/folio.css'), js = read('src/ui/folio.js');
  assert.match(css, /--f-size:max\(17px,/); assert.match(read('src/book/book.css'), /\.vivlio\.in-game\{--size:var\(--f-size\)/); assert.match(read('src/ui/reader.css'), /\.reader\{[^}]*font-size:var\(--f-size\)/);
  assert.match(js, /if \(!way \|\| calm\.matches \|\| !document\.startViewTransition \|\| moving \|\| jerky > 1 \|\| detail\.step === 'low'\)/);
  assert.match(css, /@media\(prefers-reduced-motion:reduce\)\{[^}]*\.folio-book/);
  /* The printer gets a plain sheet beside the game, inside the same fence, and the open book itself stays off the paper. */
  assert.match(read('src/book/book.css'), /@media print\{body:has\(>\.vivlio-in\.for-paper\)>:not\(\.for-paper\)\{display:none!important\}/); assert.match(css, /@media print\{\.folio\{display:none\}\}/);
  assert.match(read('src/book/held.js'), /className: 'vivlio-in for-paper'/);
  /* On 1280 x 720 a sixth of the width stays free at each side: 85.47rem wide, and the book is 56.9 of them. */
  const [, rem] = /--f-w:min\(100% - 1\.5rem,max\(([\d.]+)rem,(\d+)px\)\)/.exec(css); assert.ok(+rem <= 85.47 * 2 / 3, rem);
});

test('where he was is written down with the very piece of text, and whoever only wants the chapter and the section still finds them', () => {
  assert.deepEqual(parse('automata#table/5.3+1'), { id: 'automata', at: 'table', spot: '5.3+1' });
  assert.deepEqual([parse('automata'), parse('automata#table'), parse('automata#/2+0'), parse(''), parse(null), parse('#lexiko/abc')], [{ id: 'automata', at: '', spot: '' }, { id: 'automata', at: 'table', spot: '' }, { id: 'automata', at: '', spot: '2+0' }, { id: '', at: '', spot: '' }, { id: '', at: '', spot: '' }, { id: 'lexiko', at: 'abc', spot: '' }]);
  assert.equal(parse('words#%CE%B1').at, 'α');
  assert.deepEqual(counts(LIST, kept('automata#table/5.3+1', {}, {}), () => false).at, { chapter: '8 · Κεφάλαιο automata', section: 'Ενότητα table' });
  assert.equal(counts(LIST, kept('automata#/2+0'), () => false).at.section, '');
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
  /* What is written on the open book itself: its tabs, its way out, the ribbon, and the slip while a chapter is on its way. */
  const held = read('src/book/held.js'), tabs = [...held.match(/const SHORT[^\n]*\n/)[0].matchAll(/'([^']*[α-ωά-ώ][^']*)'/g)].map(m => m[1]), out = read('src/ui/folio.js').match(/<span>([^<]+)<\/span><\/button>/)[1];
  assert.ok(tabs.length >= 7 && tabs.includes('Περιεχόμενα') && tabs.includes('Ψάξε'), tabs.join());
  for (const t of ['Είχες μείνει στο', 'Ανοίγει…']) assert.ok(held.includes(t), t);
  for (const t of [SAYS.title, SAYS.page, ...SAYS.got, ...SAYS.there, ...face, ...card, ...tabs, out, 'Είχες μείνει στο', 'Ανοίγει…']) { assert.ok(doc.includes(t), `not in docs/script.md: ${t}`); assert.ok(t.split(' ').length <= 14, t); }
});
