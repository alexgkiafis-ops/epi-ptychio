/* The chat without a page: what may be sent, how long words stay over a head, when the field opens and what its keys do, that a stranger's
   text is only ever text, that bubbles keep clear of each other, and what the menu knows of a name and of feathers. */
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { brief, createChat, LETTERS, LINES, stay, tidy } from '../src/ui/chat.js';
import { apart, createLabels, inside } from '../src/ui/labels.js';
import { LONGEST, named, portrait, rows } from '../src/ui/self.js';
import { choices, plumage, STYLES } from '../src/player/plumage.js';

const read = path => readFileSync(new URL(`../${path}`, import.meta.url), 'utf8');

/* An element that keeps what it is told and can be sent an event. Whoever sets its innerHTML has made a stranger's text into a page. */
function element(tag = 'div') {
  const names = new Set(), heard = {}, e = { tag, children: [], style: { vars: {}, setProperty(k, v) { this.vars[k] = v; } }, attributes: {}, hidden: false, textContent: '', value: '', gone: false, focused: 0,
    scrollTop: 0, scrollHeight: 0, clientHeight: 0,
    classList: { add: (...n) => n.forEach(x => names.add(x)), remove: (...n) => n.forEach(x => names.delete(x)), contains: n => names.has(n), toggle: (n, yes) => { yes ? names.add(n) : names.delete(n); } },
    set className(v) { names.clear(); for (const n of String(v).split(/\s+/).filter(Boolean)) names.add(n); }, get className() { return [...names].join(' '); },
    set innerHTML(v) { throw new Error(`innerHTML = ${v}`); }, get innerHTML() { return ''; },
    setAttribute(k, v) { e.attributes[k] = v; }, getAttribute: k => e.attributes[k] ?? null,
    appendChild(c) { e.children.push(c); c.parent = e; return c; }, append(...c) { c.forEach(x => e.appendChild(x)); }, remove() { e.gone = true; const i = e.parent?.children.indexOf(e); if (i >= 0) e.parent.children.splice(i, 1); },
    contains: o => o === e || e.children.some(c => c.contains(o)),
    addEventListener(type, fn) { (heard[type] ??= []).push(fn); }, send(type, o = {}) { const ev = { type, target: e, stopped: false, prevented: false, stopPropagation() { ev.stopped = true; }, preventDefault() { ev.prevented = true; }, ...o }; for (const fn of heard[type] ?? []) fn(ev); return ev; },
    focus() { e.focused++; document.activeElement = e; }, blur() { if (document.activeElement === e) document.activeElement = null; e.send('blur'); },
    getBoundingClientRect: () => ({ top: 100, left: 0, bottom: 200, right: 100, width: 100, height: 100 }) };
  return e;
}
function page(more = {}) {
  globalThis.document = { createElement: element, activeElement: null, pointerLockElement: null };
  const p = { sign: element('button'), count: element('b'), box: element(), list: element('ol'), write: element(), field: element('input'), left: element('output'), send: element('button') };
  const wrote = [], sounds = [], marks = [], labels = [];
  const label = o => { const l = { ...o, shown: true, removed: false, show(yes) { l.shown = yes; return l; }, remove() { l.removed = true; } }; labels.push(l); return l; };
  const chat = createChat({ ...p, label, on: { write: t => wrote.push(t) }, sound: n => sounds.push(n), mark: n => marks.push(n), ...more });
  return { ...p, chat, wrote, sounds, marks, labels, shown: () => p.list.children.map(li => [li.children[0].children[0].textContent, li.children[0].children[1].textContent, li.className]), type(text) { p.field.value = text; p.field.send('input'); }, key: (key, o) => p.field.send('keydown', { key, ...o }) };
}

test('what is sent: one line, no spaces at its ends, 120 letters at most, and never nothing', () => {
  assert.equal(tidy('  γεια   σας \n'), 'γεια σας');
  assert.equal(tidy('a\tb\r\nc'), 'a b c', 'whatever a paste brings is one line');
  for (const nothing of ['', '   ', '\n\t', null, undefined]) assert.equal(tidy(nothing), '');
  assert.equal([...tidy('α'.repeat(300))].length, LETTERS);
  assert.equal(LETTERS, 120);
  assert.equal(tidy('😀'.repeat(200)), '😀'.repeat(120), 'a sign of two halves is never cut through');
  assert.equal(tidy('α'.repeat(119) + ' β'), 'α'.repeat(119), 'and the cut leaves no space at the end');
  assert.equal(tidy(42), '42');
  assert.equal(tidy('<b>a^n</b> q_0'), '<b>a^n</b> q_0', 'nothing is taken out of it: it is shown as letters');
});

test('words stay over a head for three seconds and longer for more of them, nine at most', () => {
  assert.equal(stay(''), 3000);
  assert.equal(stay('οκ'), 3120);
  assert.equal(stay('α'.repeat(50)), 6000);
  assert.equal(stay('α'.repeat(120)), 9000);
  assert.ok(stay('α'.repeat(100)) <= 9000);
});

test('without a line there is nothing; with one there are the count and the field, also for whoever is alone', () => {
  const p = page();
  p.chat.with(null);
  assert.ok(p.sign.hidden && p.box.hidden); assert.equal(p.chat.open(), false);
  p.chat.with(0);
  assert.ok(!p.sign.hidden && !p.box.hidden); assert.equal(p.count.textContent, '1', 'himself included');
  assert.equal(p.chat.open(), true, 'he may write also when he is alone'); p.type('είναι κανείς εδώ;'); p.key('Enter'); assert.deepEqual(p.wrote.splice(0), ['είναι κανείς εδώ;']);
  p.chat.with(3);
  assert.equal(p.count.textContent, '4'); assert.match(p.sign.attributes['aria-label'], /4/);
  assert.equal(p.chat.open(), true); assert.equal(p.chat.writing, true); assert.equal(document.activeElement, p.field, 'the field has the keyboard');
  assert.equal(p.chat.open(), false, 'it is open already');
  assert.deepEqual(p.marks, [null, 0, 3], 'the page is told, to make room for the count');
  /* The others leave, or the line breaks, in the middle of a word: he keeps his field, for the rest of the word would be keys of the game. Sent to nobody, it waits for him. */
  p.type('πες μου'); p.chat.with(0); p.chat.with(null);
  assert.equal(p.chat.writing, true); assert.ok(p.sign.hidden && !p.box.hidden); p.key('Enter');
  assert.deepEqual(p.wrote, []); assert.equal(p.chat.writing, false); assert.ok(p.box.hidden, 'and now there is nothing of it'); p.chat.with(0); p.chat.open(); assert.equal(p.field.value, 'πες μου');
});

test('it does not open in a scene, under a sheet or behind a menu', () => {
  let may = false;
  const p = page({ can: () => may });
  p.chat.with(1);
  assert.equal(p.chat.open(), false);
  may = true; p.chat.scene(true);
  assert.equal(p.chat.open(), false, 'two bars are on the picture');
  p.chat.scene(false);
  assert.equal(p.chat.open(), true);
  p.chat.scene(true);
  assert.equal(p.chat.writing, false, 'a scene that begins puts the field away');
});

test('Enter sends what he wrote and closes; an empty Enter and Esc only close; and no key of the field reaches the game', () => {
  const p = page();
  p.chat.with(1); p.chat.open();
  p.type('  έρχομαι   τώρα ');
  assert.ok(p.write.classList.contains('has'));
  const w = p.key('w');
  assert.ok(w.stopped && !w.prevented, 'a letter is his: it is written, and nobody else hears it');
  const enter = p.key('Enter');
  assert.ok(enter.stopped && enter.prevented);
  assert.deepEqual(p.wrote, ['έρχομαι τώρα']); assert.equal(p.chat.writing, false); assert.equal(p.field.value, '');

  p.chat.open(); assert.equal(p.field.value, '', 'what was sent is not there again');
  p.type('   '); assert.ok(!p.write.classList.contains('has'));
  p.key('Enter');
  assert.equal(p.wrote.length, 1, 'nothing is never sent'); assert.equal(p.chat.writing, false);

  p.chat.open(); p.type('όχι αυτό');
  const esc = p.key('Escape');
  assert.ok(esc.stopped && esc.prevented, 'Esc stays in the field: the menu does not open');
  assert.equal(p.chat.writing, false); assert.equal(p.wrote.length, 1);
  p.chat.open(); assert.equal(p.field.value, '', 'and what he gave up is gone');

  p.type('μισή κουβέ'); p.chat.close();
  p.chat.open(); assert.equal(p.field.value, 'μισή κουβέ', 'what a menu or a scene interrupted waits for him');
  p.key('Enter', { isComposing: true });
  assert.equal(p.chat.writing, true, 'an Enter that only finishes a letter with an accent sends nothing');
  p.send.send('pointerdown');
  assert.deepEqual(p.wrote, ['έρχομαι τώρα', 'μισή κουβέ'], 'the button beside the field sends too');
});

test('the field says how many letters are left only near the end', () => {
  const p = page();
  p.chat.with(1); p.chat.open();
  p.type('α'.repeat(60)); assert.equal(p.left.textContent, '');
  p.type('α'.repeat(105)); assert.equal(p.left.textContent, '15');
  p.type('α'.repeat(120)); assert.equal(p.left.textContent, '0');
});

test('a line is a name and words, set as text and never as HTML or mathematics', t => {
  t.mock.timers.enable({ apis: ['setTimeout'] });
  const p = page();
  p.chat.with(2);
  p.chat.line({ name: '<img src=x onerror=alert(1)>', text: '<script>alert(1)</script> q_0 a^n [κάτι](http://x.y)' });
  p.chat.line({ name: '', text: 'χωρίς όνομα' });
  p.chat.line({ name: 'Εγώ', text: 'δικό μου', mine: true });
  p.chat.line({ name: 'Κανείς', text: '   ' });
  const lines = p.shown();
  assert.equal(lines.length, 3, 'an empty line is no line');
  assert.deepEqual(lines[0].slice(0, 2), ['<img src=x onerror=alert', '<script>alert(1)</script> q_0 a^n [κάτι](http://x.y)'], 'letter for letter, and a name is cut too');
  assert.equal(lines[1][0], 'Περιστέρι');
  assert.match(lines[2][2], /mine/);
  const source = read('src/ui/chat.js').replace(/\/\*[^]*?\*\//g, '');
  assert.ok(!/innerHTML|insertAdjacentHTML|maths\(|outerHTML/.test(source), 'chat.js has no way of making HTML at all');
  assert.ok(!/href|<a\b/.test(source), 'and makes no links');
});

test('the last fifty lines are kept, a few stand there, and after ten quiet seconds the box goes', t => {
  t.mock.timers.enable({ apis: ['setTimeout', 'Date'] });
  const p = page({ most: () => 3 });
  p.chat.with(1);
  for (let i = 0; i < 60; i++) p.chat.line({ name: 'Α', text: 'γραμμή ' + i });
  assert.equal(p.list.children.length, LINES); assert.equal(LINES, 50);
  assert.equal(p.shown()[0][1], 'γραμμή 10', 'the oldest have gone');
  const fresh = () => p.shown().filter(l => /fresh/.test(l[2])).map(l => l[1]);
  assert.deepEqual(fresh(), ['γραμμή 57', 'γραμμή 58', 'γραμμή 59']);
  t.mock.timers.tick(9000); p.chat.line({ name: 'Β', text: 'ακόμα μία' });
  t.mock.timers.tick(9000);
  assert.ok(!p.box.classList.contains('fade'), 'a new line gives all of them ten seconds more');
  assert.deepEqual(fresh(), ['γραμμή 58', 'γραμμή 59', 'ακόμα μία']);
  t.mock.timers.tick(1100);
  assert.ok(p.box.classList.contains('fade'), 'it goes out of sight first');
  t.mock.timers.tick(700);
  assert.deepEqual(fresh(), []); assert.ok(!p.box.classList.contains('fade'), 'and then the lines are put away');
  assert.equal(p.list.children.length, LINES, 'for whoever opens the field they are all still there');
});

test('somebody else\'s line makes a small sound, his own does not, and neither does one that he cannot see', t => {
  t.mock.timers.enable({ apis: ['setTimeout', 'Date'] });
  let may = true;
  const p = page({ can: () => may });
  p.chat.with(1);
  p.chat.line({ name: 'Α', text: 'ένα' }); assert.deepEqual(p.sounds, ['hover']);
  p.chat.line({ name: 'Α', text: 'δύο' }); assert.equal(p.sounds.length, 1, 'not one for every line of somebody who writes fast');
  t.mock.timers.tick(2000);
  p.chat.line({ name: 'Εγώ', text: 'τρία', mine: true }); assert.equal(p.sounds.length, 1);
  may = false; p.chat.line({ name: 'Α', text: 'τέσσερα' }); assert.equal(p.sounds.length, 1, 'behind a menu it is only written down');
});

test('words over a head: one bubble for each, as text, with his name, and it goes by itself', t => {
  t.mock.timers.enable({ apis: ['setTimeout', 'Date'] });
  const p = page(), at = o => o;
  p.chat.with(1);
  p.chat.over({ id: 7, name: 'Μαρία', text: ' <b>γεια</b> ', at });
  assert.equal(p.labels.length, 1);
  const first = p.labels[0];
  assert.equal(first.raw, true, 'the label is told to set it as text'); assert.equal(first.text, '<b>γεια</b>'); assert.equal(first.who, 'Μαρία'); assert.match(first.look, /^speech wrote$/); assert.equal(first.at, at); assert.ok(!first.through);
  p.chat.over({ id: 7, name: 'Μαρία', text: 'και πάλι', at });
  assert.ok(first.removed, 'a new one takes the place of the old'); assert.equal(p.labels.length, 2);
  p.chat.over({ id: 'me', name: 'Εγώ', text: 'έρχομαι', mine: true, at });
  assert.equal(p.labels[2].who, '', 'his own carries no name'); assert.equal(p.labels[2].through, true, 'and no wall hides it from himself');
  p.chat.over({ id: 9, name: 'Χ', text: '  ', at }); p.chat.over({ id: 9, name: 'Χ', text: 'χωρίς σημείο' });
  assert.equal(p.labels.length, 3, 'nothing to say, or nowhere to say it: no bubble');
  t.mock.timers.tick(stay('και πάλι') - 10); assert.ok(p.labels[1].shown);
  t.mock.timers.tick(20); assert.ok(!p.labels[1].shown, 'it fades'); t.mock.timers.tick(300); assert.ok(p.labels[1].removed, 'and is gone');
  p.chat.gone('me'); assert.ok(!p.labels[2].shown); t.mock.timers.tick(300); assert.ok(p.labels[2].removed);
  p.chat.gone('nobody');
  p.chat.over({ id: 3, name: 'Σκηνή', text: 'στη σκηνή', at });
  assert.equal(p.labels[3].when(), true); p.chat.scene(true); assert.equal(p.labels[3].when(), false, 'in a scene nobody\'s words stand in the picture');
});

test('a label with a stranger\'s words sets them as text, and his name is an attribute', () => {
  const made = [];
  globalThis.document = { createElement: () => { const e = element(); made.push(e); return e; } };
  const labels = createLabels(element());
  const l = labels.add({ text: '<i>q_0</i>', at: { x: 0, y: 1, z: 0 }, look: 'speech wrote', raw: true, who: '<b>Μαρία</b>' });
  const body = made[1];
  assert.equal(body.textContent, '<i>q_0</i>', 'no mathematics, no tags'); assert.equal(body.attributes['data-who'], '<b>Μαρία</b>');
  l.set('a^n'); assert.equal(body.textContent, 'a^n');
  assert.match(made[0].className, /speech wrote/);
  const css = read('src/ui/chat.css');
  assert.match(css, /\.label\.speech\.wrote>span\{[^}]*overflow-wrap:anywhere/, 'a word without end is broken');
  assert.match(css, /\.label\.speech\.wrote>span\[data-who\]::before\{content:attr\(data-who\)/, 'the name is drawn from the attribute: text again');
  assert.match(css, /\.chat li>p\{[^}]*overflow-wrap:anywhere/);
});

test('two bubbles never lie on each other: the nearer keeps its head, and his own gives way', () => {
  const b = (nx, ny, d, more) => ({ nx, ny, w: 200, h: 60, d, ...more });
  let [near, far] = apart([b(500, 300, 9), b(560, 310, 4)]);
  assert.equal(near.d, 4); assert.equal(near.ny, 310, 'the nearer stays');
  assert.ok(far.ny < 310 - 60 - 10, `the other stands over it (${far.ny})`);
  const alone = apart([b(100, 300, 5), b(700, 300, 6)]);
  assert.deepEqual(alone.map(l => l.ny), [300, 300], 'side by side nothing moves');
  const [hers, his] = apart([b(640, 300, 3, { through: true }), b(600, 290, 8)]);
  assert.ok(!hers.through && hers.ny === 290, 'hers stays over her head'); assert.ok(his.through && his.ny < 290 - 60 - 10, 'his own moves');
  const three = apart([b(500, 400, 3), b(510, 400, 5), b(520, 400, 7)]);
  for (let i = 1; i < 3; i++) assert.ok(three[i].ny <= three[i - 1].ny - 60 - 20, 'three of them are a pile');
  const low = apart([b(500, 150, 3), b(520, 155, 6)], 844);
  assert.equal(low[1].ny, 155, 'where over it would be up among the signs, it keeps its height'); assert.ok(low[1].nx >= 500 + 200, `and stands beside it (${low[1].nx})`);
  const edge = apart([b(700, 150, 3), b(720, 155, 6)], 844);
  assert.ok(edge[1].nx <= 700 - 200, 'on the side where there is room for it');
});

test('a name is one line of sixteen letters at most', () => {
  assert.equal(LONGEST, 16);
  assert.equal(named('  Αλέκος  '), 'Αλέκος');
  assert.equal(named('Ο  Αλέκος\nο μεγάλος'), 'Ο Αλέκος ο μεγάλ');
  assert.equal(named('α'.repeat(40)).length, 16);
  for (const none of ['', '   ', null, undefined]) assert.equal(named(none), '', 'none: he is called as his pigeon is numbered');
  assert.match(rows(), /maxlength="16"/);
});

test('the menu offers six coats, three necks and three ties, and his picture wears what he chose', () => {
  const html = rows();
  for (const [name, n] of [['coat', 6], ['neck', 3], ['tie', 3]]) assert.equal(html.match(new RegExp(`data-wear="${name}"`, 'g')).length, n, name);
  assert.equal(html.match(/role="radiogroup"/g).length, 3, 'each is a group the keys of the menu can walk');
  assert.ok(!/class="row[^"]*"[^>]*>\s*<input class="called"/.test(html) && /<button class="row me">/.test(html), 'the name is a button, so that W and S walk past it');
  for (const style of [0, 13, 40, STYLES - 1]) {
    const { coat, neck, accent } = plumage(style), svg = portrait(style);
    for (const colour of [coat[3], coat[4], neck[2], neck[4], accent[1], accent[3]]) assert.ok(svg.includes(`fill="${colour}"`), `style ${style}: ${colour}`);
  }
  assert.notEqual(portrait(0), portrait(1)); assert.equal(portrait(-5), portrait(0), 'a style that does not exist is the first');
  assert.deepEqual(choices(13), { coat: 1, neck: 2, tie: 0 });
});

test('the chat is part of the page: its sheet is linked, it stays out of a scene, and it does not move for whoever wants no motion', () => {
  assert.match(read('index.html'), /<link rel="stylesheet" href="\/src\/ui\/chat\.css">/);
  const css = read('src/ui/chat.css').replace(/\/\*[^]*?\*\//g, ''), ui = read('src/ui/ui.js');
  assert.match(css, /#ui:is\(\[data-bars\],\[data-exam\]\) \.chat,#ui\[data-bars\] \.online\{opacity:0;visibility:hidden/);
  assert.match(css, /@media\(prefers-reduced-motion:reduce\)\{\s*\.chat li\.new>p,\.label\.speech\.wrote>span\{animation:none\}/);
  assert.match(css, /#ui\[data-hands=touch\] \.chat input\{[^}]*font-size:16px/, 'smaller letters make an iPhone zoom into the page');
  assert.match(ui, /class="lines" role="log" aria-live="polite"/, 'the box is a polite live region');
  assert.match(ui, /maxlength="120"/);
  assert.match(ui, /if \(to !== 'play'\) chat\.close\(\)/, 'a menu puts the field away');
  const loose = [...css.matchAll(/([^{}]+)\{/g)].flatMap(m => m[1].split(',')).map(s => s.trim()).filter(s => /\.label\b/.test(s) && /(^|[^>\s])\s+span\b/.test(s));
  assert.deepEqual(loose, [], 'a label styles only its own box: `>span`');
});

/* ---------- What the first one who tried it found (25/12/2026) ---------- */
test('whoever writes too fast is told, and keeps what he has written', () => {
  let may = true; const wrote = [], p = page({ on: { write: t => { if (!may) return false; wrote.push(t); } } }); p.chat.with(1); p.chat.open(); p.type('ναι'); may = false; p.key('Enter');
  assert.equal(p.chat.writing, true); assert.equal(p.field.value, 'ναι'); assert.equal(p.left.textContent, 'Λίγο πιο αργά'); assert.deepEqual(wrote, []); may = true; p.key('Enter'); assert.deepEqual(wrote, ['ναι']); assert.equal(p.chat.writing, false);
});
test('over a head stands the beginning of a long line, inside the picture, and beside another one it does not leap over', () => {
  assert.equal(brief('ω'.repeat(120)).length, 84); assert.ok(brief('ω'.repeat(120)).endsWith('…')); assert.equal(brief('γεια'), 'γεια');
  const l = (x, y, w = 200, h = 80) => ({ px0: x, py0: y, nx: x, ny: y, w, h }), top = l(400, 60), side = l(30, 300), out = l(-40, 300); for (const b of [top, side, out]) inside(b, 800, 400); assert.ok(top.ny - 80 - 20 >= 0 && side.nx - 100 >= 0); assert.equal(out.nx, -40, 'his head is not in the picture');
  /* He walks past her, close under the top of the picture: the one behind stays on the side it was given. */
  const near = { w: 160, h: 60, d: 3 }, far = { w: 160, h: 60, d: 6 }, sides = new Set(); for (let x = 380; x <= 420; x += 4) { Object.assign(near, { nx: 400, ny: 120 }); Object.assign(far, { nx: x, ny: 118 }); apart([near, far], 800); sides.add(Math.sign(far.nx - 400)); } assert.equal(sides.size, 1);
});
test('on a phone what can be read over a head is not in the box as well, and does not come up there afterwards', t => {
  t.mock.timers.enable({ apis: ['setInterval', 'setTimeout', 'Date'] }); const p = page({ hands: () => 'touch' }); p.chat.with(1); p.chat.line({ id: 7, name: 'Εύα', text: 'εδώ' }); p.chat.over({ id: 7, name: 'Εύα', text: 'εδώ', at: () => null }); const li = p.list.children[0]; p.labels[0].on = true; t.mock.timers.tick(200);
  assert.ok(li.classList.contains('told')); p.labels[0].on = false; t.mock.timers.tick(200); assert.ok(!li.classList.contains('told'), 'she has gone out of the picture'); p.labels[0].on = true; t.mock.timers.tick(200); p.chat.gone(7); assert.ok(!li.classList.contains('fresh'));
});
