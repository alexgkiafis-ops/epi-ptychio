/* Progress that cannot be lost: written in time, read with suspicion, joined and never swapped.
   The newer list of unread lines can be shorter, even empty. */
import test from 'node:test';
import assert from 'node:assert/strict';
import { createSave } from '../src/game/save.js';

const KEY = 'study-project/progress', NOW = new Date(2026, 11, 23, 14, 46).getTime();
/** One browser. Two saves over it are two tabs. */
function browser(kept = {}) {
  const shelf = new Map(Object.entries(kept));
  let writes = 0;
  const store = () => ({ getItem: k => shelf.get(k) ?? null, setItem: (k, v) => { shelf.set(k, v); if (k === KEY) writes++; } });
  return { shelf, store, get writes() { return writes; } };
}
const tab = (b, now = () => NOW) => createSave({ store: b.store, now });
const plain = v => JSON.parse(JSON.stringify(v));
const file = (courses, more) => JSON.stringify({ game: 'epi-ptychio', version: 2, when: NOW, courses, ...more });
/** Runs f as if in a page, and returns what fires its events. */
function page(f) {
  const heard = {}, listen = (type, fn) => (heard[type] ??= []).push(fn), was = [globalThis.document, globalThis.addEventListener];
  globalThis.document = { hidden: false, addEventListener: listen }; globalThis.addEventListener = listen;
  const fire = (type, e) => heard[type].forEach(fn => fn(e));
  try { return f(fire); } finally { [globalThis.document, globalThis.addEventListener] = was; }
}
let seed = 11;
const rnd = () => (seed = seed * 16807 % 2147483647) / 2147483647, pick = l => l[Math.floor(rnd() * l.length)];

test('what one visit keeps, the next one finds, in the same objects for as long as it lasts', t => {
  t.mock.timers.enable({ apis: ['setTimeout'] });
  const b = browser(), a = tab(b), k25 = a.course('k25');
  assert.deepEqual(plain(k25), { at: null, places: {}, skills: {}, notes: {}, saved: {}, awards: {}, seen: {} });
  k25.at = 'k25/gate';
  const mem = k25.places['k25/gate'] = { open: true, words: 3 };
  a.keep(); mem.words = 4; a.keep(); a.keep();
  assert.equal(b.writes, 0, 'not on every change');
  t.mock.timers.tick(1000);
  assert.equal(b.writes, 1, 'but once, a moment later');
  assert.deepEqual(plain(tab(b).course('k25').places), { 'k25/gate': { open: true, words: 4 } });
  assert.equal(a.course('k25'), k25);
  assert.equal(a.data.courses.k25.places['k25/gate'], mem);
});

test('a page that is being hidden or closed writes at once', () => page(fire => {
  const b = browser(), a = tab(b);
  a.course('k25').seen.meet = true; a.keep();
  assert.equal(b.writes, 0);
  document.hidden = true; fire('visibilitychange');
  assert.equal(b.writes, 1);
  a.course('k25').seen.gate = true; a.keep();
  assert.equal(b.writes, 2, 'and what changes while hidden does not wait either');
  document.hidden = false; a.course('k25').seen.last = true; a.keep(); fire('pagehide');
  assert.deepEqual(plain(tab(b).course('k25').seen), { meet: true, gate: true, last: true });
}));

test('a browser that keeps nothing never stops the game, and says so once', () => {
  const shut = () => { throw new Error('SecurityError'); };
  for (const store of [shut, () => undefined, () => ({ getItem: () => null, setItem: shut })]) page(fire => {
    const a = createSave({ store, now: () => NOW }), said = [];
    a.on(why => said.push(why));
    document.hidden = true;
    for (let i = 0; i < 3; i++) { a.course('k25').notes['n' + i] = 1; a.keep(); }
    assert.match(a.trouble, /αρχείο/); assert.deepEqual(said, ['trouble']);
    const r = a.merge(file({ k25: { notes: { other: 1 } } }));
    assert.ok(r.ok); assert.match(r.summary, /^Ήρθε 1 σημείωση\. .*δεν κρατάει/, 'it came, but only until they leave');
    assert.equal(a.read(a.text()).summary, 'Πρόοδος από 23/12/2026: 4 σημειώσεις.', 'the file still works');
    a.reset(); fire('pagehide');
  });
});

test('a file that is not ours, or half of it, or from the future, changes nothing and says why', () => {
  const a = tab(browser()), whole = a.text();
  a.course('k25').saved.porter = NOW;
  const before = a.text(), cases = {
    'Δεν έχει τίποτα': ['', '  \n', null, undefined],
    'δεν αναγνωρίζει': ['καλημέρα', '{}', '[]', '42', 'null', '{"game":"tetris"}', '{ not json', '"epi"', '['.repeat(1e5), '\u0000\u0001PK', { courses: {} }],
    'Λείπει ένα κομμάτι': [whole.slice(0, -40), whole.slice(5, 60), '{"game":"epi-ptychio"}', file([]), file({}, { version: 'x' }), file({}, { version: 0 })],
    'νεότερη έκδοση': [file({}, { version: 3 })]
  };
  for (const [message, texts] of Object.entries(cases)) for (const text of texts) for (const r of [a.read(text), a.merge(text)]) {
    assert.equal(r.ok, false); assert.ok(r.error.includes(message), `${String(text).slice(0, 30)} → ${r.error}`);
  }
  assert.ok(a.read(file({ k25: { places: { x: JSON.parse('['.repeat(60) + ']'.repeat(60)) } } })).error, 'nested on purpose');
  assert.equal(a.text(), before);
});

test('whatever has the wrong shape is left out, and nobody gets into the prototype', () => {
  const a = tab(browser());
  const r = a.merge(`{"game":"epi-ptychio","version":1,"when":"soon","wiped":1e300,"courses":{"k04":7,"k06":["x"],"__proto__":{"places":{"evil":true}},
    "k25":{"at":{"x":1},"places":5,"skills":null,"notes":["a"],"saved":{"__proto__":{"evil":true},"porter":${NOW}},"later":{"kept":1},"constructor":{"prototype":{"evil":true}}}}}`);
  assert.ok(r.ok);
  assert.deepEqual(Object.keys(a.data.courses), ['k25']);
  const { at, places, skills, notes, saved, later } = a.course('k25');
  assert.deepEqual(plain({ at, places, skills, notes, saved, later }), { at: null, places: {}, skills: {}, notes: {}, saved: { porter: NOW }, later: { kept: 1 } });
  assert.equal({}.evil, undefined); assert.equal(a.data.wiped, 0);
  assert.equal(a.course('constructor').at, null, 'an id that every object already has');
});

test('text that went through a mail still works', () => {
  const a = tab(browser()), b = tab(browser());
  a.course('k25').awards.first = NOW;
  a.course('k25').places.gate = { said: 'καλημέρα, «κόσμε»', words: ['ab', 'ba'] };
  const sent = `Γεια! Η πρόοδός μου:\r\n\r\n${a.text().replaceAll('  ', ' \u00a0').replaceAll('\n', '\r\n')}\r\n--\r\nΣτάλθηκε από κινητό`;
  assert.equal(b.merge(sent).summary, 'Ήρθε 1 διάκριση.');
  assert.deepEqual(plain(b.course('k25')), plain(a.course('k25')));
});

test('progress that is broken in the browser is put aside, and progress from a newer version is not touched', () => {
  const b = browser({ [KEY]: '{"game":"epi-ptychio","version":1,"cour' });
  page(fire => {
    const a = tab(b);
    assert.match(a.trouble, /χάλασε/);
    a.course('k25').seen.meet = true; a.keep(); fire('pagehide');
    assert.equal(a.trouble, null, 'from here on it is kept again');
    assert.equal(b.shelf.get(KEY + '/broken'), '{"game":"epi-ptychio","version":1,"cour');
    assert.ok(tab(b).course('k25').seen.meet);
  });
  const text = file({ k25: { at: 'k25/moon' } }, { version: 9 }), later = browser({ [KEY]: text });
  page(fire => {
    const a = tab(later);
    assert.match(a.trouble, /νεότερη/);
    a.course('k25').seen.meet = true; a.keep(); fire('pagehide');
    const before = a.text(), said = [];
    a.on(why => said.push(why));
    for (const r of [a.merge(file({ k25: { saved: { porter: NOW } } })), a.reset()]) { assert.equal(r.ok, false); assert.match(r.error, /Ανανέωσε τη σελίδα/); }
    assert.deepEqual([later.shelf.get(KEY), a.text(), said], [text, before, []], 'nothing was done, and nothing was said to be done');
  });
  /* The other tab was opened after the game was updated, and this one has not heard of it yet. */
  const behind = browser(), a = tab(behind);
  a.course('k25').seen.meet = true;
  behind.shelf.set(KEY, text);
  assert.equal(a.reset().ok, false); assert.ok(a.course('k25').seen.meet); assert.equal(behind.shelf.get(KEY), text);
});

test('joining: every rule by name, in the objects that places already hold', () => {
  const a = tab(browser()), k25 = a.course('k25'), mem = k25.places.gate = { open: false, tries: 7, doors: ['north', 'west'], tape: ['a', 'a'], who: 'old', deep: { x: true }, empty: '', none: null }, { doors, deep } = mem;
  Object.assign(k25, { saved: { porter: NOW }, awards: { first: NOW - 5 }, notes: { dfa: 2, nfa: 1 } });
  a.keep();
  const r = a.merge(file({ k25: { places: { gate: { open: true, tries: 3, doors: ['west', 'south', 'east'], tape: ['b', 'b', 'a'], who: 'new', deep: { x: false, y: 2 }, empty: 'said', none: 0 }, hall: { lit: true } },
    saved: { porter: NOW - 9, waiter: NOW }, awards: { first: NOW }, notes: { dfa: 1, regex: 1 } }, k06: { seen: { bell: true } } }, { when: NOW + 1 }));
  assert.deepEqual(r, { ok: true, summary: 'Ήρθαν 1 σωσμένος και 1 σημείωση.' });
  assert.deepEqual(plain(mem), { open: true, tries: 7, doors: ['west', 'south', 'east', 'north'], tape: ['b', 'b', 'a'], who: 'new', deep: { x: true, y: 2 }, empty: 'said', none: 0 });
  assert.ok(k25.places.gate === mem && mem.doors === doors && mem.deep === deep, 'nobody is left holding an old copy');
  assert.deepEqual(plain([k25.saved, k25.awards, k25.notes]), [{ porter: NOW - 9, waiter: NOW }, { first: NOW - 5 }, { dfa: 2, nfa: 1, regex: 1 }]);
  assert.ok(a.course('k06').seen.bell && k25.places.hall.lit);
  a.merge(file({ k25: { places: { gate: { who: 'older' } } } }, { when: NOW - 1 }));
  assert.equal(mem.who, 'new', 'of two texts the one written last');
});

test('a text with a number of its own: the later version wins whole, whichever file was written last', () => {
  for (const [n, k, best] of [[3, 2, 'mine'], [2, 3, 'theirs']]) for (const [mine, theirs] of [[NOW, NOW + 9], [NOW + 9, NOW]]) {
    const a = tab(browser(), () => mine), mem = a.course('k25').places.x = { built: { n, text: 'mine' } };
    a.keep();
    assert.ok(a.merge(file({ k25: { places: { x: { built: { n: k, text: 'theirs' } } } } }, { when: theirs })).ok);
    assert.deepEqual(plain(mem.built), { n: Math.max(n, k), text: best });
  }
});

test('what is finished wins over what is not, however often the other was tried, in whatever order they come', () => {
  const saves = [{ n: 8, text: 'finished', whole: true }, { n: 16, text: 'tried more' }, { n: 5, text: 'finished sooner', whole: true }, { n: 16, text: 'tried as much' }];
  const orders = l => l.length < 2 ? [l] : l.flatMap((x, i) => orders([...l.slice(0, i), ...l.slice(i + 1)]).map(o => [x, ...o]));
  for (const order of orders([0, 1, 2, 3])) for (const later of [1, -1]) {
    const a = tab(browser(), () => 1);
    order.forEach((i, at) => a.merge(file({ k25: { places: { x: { built: saves[i] } } } }, { when: NOW + later * at })));
    assert.deepEqual(plain(a.course('k25').places.x.built), saves[0], order.join());
  }
});

test('a save from the old beginning of Κ25 leads to the new one, and keeps what was learned', () => {
  const old = { version: 1 }, k25 = { at: 'k25/lodge', places: { k25: { sheet: true, desk: true }, 'k25/doors': { neos: { open: true } }, 'k25/head': { x: 1 }, 'k25/coast': { at: 'tolls' } },
    skills: { 'dfa-run': { n: 2 } }, notes: { 'dfa-run': 1 }, saved: { argyris: NOW }, awards: { 'june-1a': NOW, novel: NOW }, seen: { door: true } }, campus = { places: { yard: { bag: true, hello: true } } };
  const fresh = { at: null, places: { 'k25/coast': { at: 'tolls' } }, skills: k25.skills, notes: k25.notes, saved: {}, awards: {}, seen: {} };
  const a = tab(browser({ [KEY]: file({ k25, campus }, old) }));
  assert.deepEqual(plain(a.course('k25')), fresh, 'out of the browser'); assert.deepEqual(plain(a.course('campus').places), campus.places);
  const c = tab(browser()); assert.ok(c.merge(file({ k25 }, old)).ok); assert.deepEqual(plain(c.course('k25')), fresh, 'and out of a file');
  const n = tab(browser()); n.merge(file({ k25 })); assert.deepEqual(plain(n.course('k25')), k25, 'whoever has done them in the new game keeps them');
  assert.ok(tab(browser()).merge(file({ k25: { at: 'k25/head' }, k04: { saved: 7 } }, old)).ok, 'whatever is missing or broken in it');
});

test('you go on from where whoever has done more had got to', () => {
  const far = { at: 'k25/turing', seen: { a: true, b: true, c: true }, places: { x: {}, y: {} } }, near = { at: 'k25/class', seen: { a: true } };
  for (const [here, comes, at] of [[near, far, 'k25/turing'], [far, near, 'k25/turing'], [{}, near, 'k25/class'], [near, { seen: { a: true, b: true } }, 'k25/class'], [near, { ...near, at: 'k25/yard' }, 'k25/yard']]) {
    const a = tab(browser());
    a.merge(file({ k25: here })); a.data.when = NOW;
    a.merge(file({ k25: comes }, { when: NOW + 1 }));
    assert.equal(a.course('k25').at, at);
  }
});

/** Is all of a in b? Numbers may have grown, lists of names may have more, texts may have been written again. */
function within(a, b, path = '') {
  if (!a) return;   /* nothing yet */
  if (typeof a === 'number' && typeof b === 'number') return assert.ok(b >= a, `${path}: ${a} became ${b}`);
  if (Array.isArray(a) && Array.isArray(b)) return assert.ok(a.every(v => typeof v === 'string') && new Set(a).size === a.length && b.every(v => typeof v === 'string') ? a.every(v => b.includes(v)) || b.length >= a.length : b.length >= a.length, path);
  if (typeof a === 'object' && typeof b === 'object' && !Array.isArray(a) && !Array.isArray(b)) return Object.keys(a).forEach(k => within(a[k], b[k], `${path}.${k}`));
  assert.ok(b, `${path}: ${JSON.stringify(a)} became ${JSON.stringify(b)}`);
}
const value = (deep = 0) => pick([() => true, () => false, () => null, () => Math.floor(rnd() * 9), () => pick(['', 'q0', 'aabb']), () => Array.from({ length: rnd() * 4 }, () => pick(['n', 's', 'e', 'w'])),
  () => Array.from({ length: rnd() * 3 }, () => ({ v: Math.floor(rnd() * 5) })), ...deep < 3 ? [() => things(deep + 1), () => things(deep + 1)] : []])();
const things = deep => Object.fromEntries(Array.from({ length: rnd() * 5 }, () => [pick(['a', 'b', 'c', 'd', 'constructor', 'length']), value(deep)]));
const times = () => Object.fromEntries(Array.from({ length: rnd() * 4 }, () => [pick(['porter', 'waiter', 'clerk']), 1 + Math.floor(rnd() * 1e9)]));
const some = () => ({ k25: { at: pick([null, 'k25/a', 'k25/b']), places: things(0), skills: things(1), notes: things(3), saved: times(), awards: times(), seen: { a: rnd() > .5, b: rnd() > .5 } } });

test('three hundred pairs of random saves: nothing is ever lost, twice is the same as once, and the order does not matter', () => {
  for (let i = 0; i < 300; i++) {
    const [x, y] = [some(), some()], [fx, fy] = [file(x, { when: NOW + 1 }), file(y, { when: NOW + 2 })];
    const join = (...files) => { const a = tab(browser(), () => 1); files.forEach(f => { const r = a.merge(f); assert.ok(r.ok && r.summary); a.data.when = Math.max(...files.slice(0, files.indexOf(f) + 1).map(g => JSON.parse(g).when)); }); return plain(a.data.courses); };
    const xy = join(fx, fy);
    for (const [part, whole] of [[x, xy], [y, xy]]) {
      const { saved, awards, ...rest } = part.k25;
      within(rest, whole.k25);
      for (const [k, list] of [['saved', saved], ['awards', awards]]) for (const w in list) assert.ok(whole.k25[k][w] > 0 && whole.k25[k][w] <= list[w], 'the first time counts');
    }
    /* The order inside a list or an object, and which kind of nothing it is, say nothing about what the player did. */
    const same = v => Array.isArray(v) ? v.map(same).sort((a, b) => JSON.stringify(a) < JSON.stringify(b) ? -1 : 1) : v && typeof v === 'object' ? Object.fromEntries(Object.keys(v).sort().map(k => [k, same(v[k])])) : v || null;
    assert.deepEqual(same(join(fx, fy, fy, fx)), same(xy));
    assert.deepEqual(same(join(fy, fx)), same(xy));
  }
});

test('the game open in two tabs: both play, nothing is lost', () => page(fire => {
  const b = browser(), one = tab(b), two = tab(b), said = [];
  two.on(why => said.push(why));
  document.hidden = true;                          /* so that every change is written at once */
  const mem = two.course('k25').places.gate = { open: true };
  one.course('k25').places.gate = { words: 5 }; one.keep();
  two.keep();                                      /* it had not heard about the other tab */
  assert.deepEqual(plain(tab(b).course('k25').places.gate), { open: true, words: 5 });
  assert.equal(mem.words, 5); assert.deepEqual(said, ['tab']);
  one.course('k25').saved.porter = NOW; one.keep();
  fire('storage', { key: 'somebody else' }); assert.ok(!two.course('k25').saved.porter);
  fire('storage', { key: KEY }); assert.ok(two.course('k25').saved.porter);
}));

test('starting again empties every tab, old progress does not creep back, and it can be undone', () => page(fire => {
  let clock = NOW;
  const b = browser(), one = tab(b, () => ++clock), two = tab(b, () => ++clock), said = [];
  document.hidden = true;
  one.course('k25').saved.porter = NOW; one.keep(); fire('storage', { key: KEY });
  two.on(why => said.push(why)); one.on(why => said.push('here ' + why));
  const { ok, text: old } = one.reset();
  assert.ok(ok);
  fire('storage', { key: KEY });
  assert.deepEqual(said, ['here reset', 'reset']);
  two.course('k25').seen.meet = true; two.keep();
  assert.deepEqual(plain(tab(b).data.courses.k25.saved), {});
  assert.deepEqual(plain(tab(b).data.courses.k25.seen), { meet: true });
  fire('storage', { key: KEY });
  assert.equal(one.merge(old).summary, 'Ήρθε 1 σωσμένος.');
  assert.ok(tab(b).course('k25').saved.porter && tab(b).course('k25').seen.meet);
}));

test('one place that remembers something impossible does not cost the others their progress', t => {
  const b = browser(), said = t.mock.method(console, 'error', () => {});
  page(fire => {
    const a = tab(b), loop = {}; loop.self = loop;
    a.course('k25').places.bad = { fine: 1, mesh: loop, big: 5n }; a.course('k25').places.good = { open: true };
    a.keep(); fire('pagehide');
    assert.deepEqual(plain(tab(b).course('k25').places), { bad: { fine: 1, mesh: null, big: null }, good: { open: true } });
    assert.match(said.mock.calls[0].arguments[0], /places\.bad\.(mesh|big)/);
    assert.ok(a.read(a.text()).ok);
  });
});

test('the file: named after the day, readable, and it says what is in it', () => {
  const late = tab(browser(), () => new Date(2026, 0, 5, 0, 30).getTime()), a = tab(browser());
  assert.equal(late.fileName(), 'epi-ptychio-2026-01-05.json', 'the day here, not in Greenwich');
  assert.equal(a.read(a.text()).summary, 'Πρόοδος: μόλις είχες αρχίσει.');
  Object.assign(a.course('k25'), { places: { gate: { open: true, words: ['ab', 'ba'] } }, saved: { a: 1, b: 2, c: 3 }, notes: { x: 1 }, awards: { p: 1, q: 1 } });
  a.keep();
  assert.ok(a.text().includes('\n        "gate": { "open": true, "words": ["ab", "ba"] }\n'));
  assert.deepEqual(a.read(a.text()), { ok: true, summary: 'Πρόοδος από 23/12/2026: 3 σωσμένοι, 1 σημείωση και 2 διακρίσεις.' });
  assert.equal(a.merge(a.text()).summary, 'Τα είχες ήδη όλα εδώ.');
  assert.equal(a.merge(file({ k25: { seen: { door: true } } })).summary, 'Ενώθηκε με ό,τι είχες εδώ.');
});

test('somebody who listens and breaks does not stop the others, and can leave', t => {
  t.mock.method(console, 'error', () => {});
  const a = tab(browser()), said = [];
  a.on(() => { throw new Error('mine'); });
  const off = a.on(why => said.push(why));
  a.reset(); off(); a.reset();
  assert.deepEqual(said, ['reset']);
});

test('merging a newer visit cannot bring back the lines already read', () => {
  const a = tab(browser()), places = a.course('k25').places;
  places.coast = { owed: ['b#accepts', 'b#double'] }; a.keep();
  const later = owed => file({ k25: { places: { coast: { owed } } } }, { when: NOW + 1000 });
  assert.ok(a.merge(later(['b#double'])).ok); assert.deepEqual(places.coast.owed, ['b#double']);
  places.coast.owed = []; a.keep(); assert.ok(a.merge(file({ k25: { places: { coast: { owed: ['b#double'] } } } }, { when: NOW - 1 })).ok);
  assert.deepEqual(places.coast.owed, []);
});
