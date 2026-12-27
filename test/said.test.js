/* «Ό,τι ειπώθηκε ξαναδιαβάζεται»: what was said is written down, the talk box turns back to it, the task opens where the thing is,
   and whoever talks from far away or out of the picture is pointed at. */
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { PerspectiveCamera, Vector3 } from 'three';
import { createGoal } from '../src/ui/goal.js';
import { createRecord, roll } from '../src/ui/said.js';
import { createSpeech } from '../src/ui/speech.js';
import { circle } from '../src/engine/physics.js';
import { createVoice } from '../src/ui/voice.js';

/* Just enough of a page: boxes with classes, children and a few attributes. */
function el(more = {}) {
  const names = new Set(), e = { style: {}, children: [], innerHTML: '', textContent: '', hidden: false, attrs: {}, parentNode: null,
    classList: { add: (...n) => n.forEach(x => names.add(x)), remove: (...n) => n.forEach(x => names.delete(x)), contains: n => names.has(n), toggle: (n, yes) => { (yes ?? !names.has(n)) ? names.add(n) : names.delete(n); } },
    set className(v) { names.clear(); for (const n of String(v).split(/\s+/).filter(Boolean)) names.add(n); }, get className() { return [...names].join(' '); },
    appendChild(c) { e.children.push(c); c.parentNode = e; return c; }, append(...c) { e.children.push(...c); }, replaceChildren(...c) { e.children = c; },
    setAttribute(k, v) { e.attrs[k] = String(v); }, querySelector: () => null, get firstChild() { return e.children[0]; }, ...more };
  return e;
}
globalThis.document = { createElement: () => el(), createDocumentFragment: () => el() };
const store = () => { const kept = {}; return { getItem: k => kept[k] ?? null, setItem(k, v) { kept[k] = String(v); }, removeItem(k) { delete kept[k]; } }; };

/* ---------- The record ---------- */
test('lines are kept in the conversation they belong to: another place, or a silence, begins a new one', () => {
  let t = 0;
  const r = createRecord({ store: store, now: () => t });
  const a = r.add({ who: 'Γιαγιά', text: 'Έλα, παιδί μου.' }, { where: 'Αυλή', task: 'Μίλα στη γιαγιά σου' });
  t = 20; assert.equal(r.add({ who: 'Γιαγιά', text: 'Σου έφερα την τσάντα.' }, { where: 'Αυλή' }), a, 'a line that is still on the screen is no silence, however long it is read');
  r.rest(); t = 25; assert.equal(r.add({ text: 'Βαριά είναι.' }, { where: 'Αυλή' }), a, 'five seconds after it left');
  r.add({ who: 'Εσύ', text: 'Ναι.', mine: true }, { where: 'Αυλή' });
  assert.deepEqual(a.lines.map(l => [l.who, l.text, l.task, !!l.mine]), [['Γιαγιά', 'Έλα, παιδί μου.', 'Μίλα στη γιαγιά σου', false], ['Γιαγιά', 'Σου έφερα την τσάντα.', null, false], ['', 'Βαριά είναι.', null, false], ['Εσύ', 'Ναι.', null, true]]);
  r.rest(); t = 40; const b = r.add({ who: 'Φύλακας', text: 'Δεν περνάει κανείς.' }, { where: 'Αυλή' });
  assert.notEqual(b, a, 'after a silence'); assert.equal(r.talk, b);
  assert.notEqual(r.add({ who: 'Φύλακας', text: 'Εδώ περνάς.' }, { where: 'Αίθουσα' }), b, 'in another place');
  assert.equal(r.talks.length, 3);
});

test('what was said several times in a row stands there once, one line or a few of them, and what is said between two of them is kept', () => {
  let t = 0;
  const r = createRecord({ store, now: () => t }), who = 'Γιαγιά', say = (...lines) => { for (const text of lines) r.add({ who, text }, { where: 'Χωριό' }); return r.talk.lines.map(l => l.text); };
  assert.deepEqual(say('Έλα κι εσύ.', 'Έλα κι εσύ.', 'Έλα κι εσύ.'), ['Έλα κι εσύ.']);
  assert.deepEqual(say('α', 'β', 'α', 'β', 'α', 'β'), ['Έλα κι εσύ.', 'α', 'β'], 'two lines, three times');
  assert.deepEqual(say('α', 'γ', 'α'), ['Έλα κι εσύ.', 'α', 'β', 'α', 'γ', 'α'], 'not the same words: nothing is lost');
  r.rest(); t = 30; say('Κλειστό.'); r.rest(); t = 60; say('Κλειστό.'); r.rest(); t = 90; say('Κλειστό.');
  assert.equal(roll(r.talks).match(/Κλειστό/g).length, 1, 'and on the page also when a while lies between them');
});

test('the last lines come back after the page is loaded again, marked as old, and «Σβήσ’ τα όλα» forgets them', () => {
  const box = store(), keep = () => box;
  const r = createRecord({ store: keep, now: () => 0 });
  for (let i = 0; i < 100; i++) r.add({ who: i % 2 ? 'Α' : '', text: `γραμμή ${i}` }, { where: i < 50 ? 'Αυλή' : 'Ακτή', task: 'Πήγαινε' });
  const again = createRecord({ store: keep, now: () => 0 }), lines = again.talks.flatMap(t => t.lines);
  assert.ok(again.talks.every(t => t.old) && again.talk === null, 'nothing of it is the conversation of now');
  assert.equal(lines.length, 60); assert.deepEqual([lines[0].text, lines.at(-1).text, lines.at(-1).who, lines.at(-1).task], ['γραμμή 40', 'γραμμή 99', 'Α', 'Πήγαινε']);
  assert.deepEqual(again.talks.map(t => t.where), ['Αυλή', 'Ακτή']);
  again.add({ who: 'Β', text: 'νέα' }, { where: 'Ακτή' }); assert.equal(again.talks.at(-1).old, undefined);
  again.clear(); assert.equal(again.talks.length, 0); assert.equal(createRecord({ store: keep }).talks.length, 0);
  box.setItem('study-project/said', '{"not":"a list"'); assert.equal(createRecord({ store: keep }).talks.length, 0, 'whatever else is in there is not read');
  assert.equal(createRecord({ store: () => { throw new Error('private'); } }).add({ text: 'α' }).lines.length, 1, 'a browser that keeps nothing still has the visit');
});

test('the page: who said what under the name of the place, the task whenever it is another one, and at the foot what is asked now', () => {
  const talks = [{ where: 'Ακτή', old: true, lines: [{ who: 'Φύλακας', text: 'Παλιό.', task: 'Πήγαινε στο διόδιο' }] },
    { where: 'Ακτή', lines: [{ who: 'Φύλακας', text: 'Βάλε το q_0.', task: 'Πήγαινε στο διόδιο' }, { who: '', text: 'Τι είναι αυτό;', task: 'Πήγαινε στο διόδιο' }, { who: 'Εσύ', text: '<b>Ναι</b>', task: 'Φτιάξε τη μηχανή', mine: true }] }];
  const html = roll(talks, { text: 'Φτιάξε τη μηχανή', want: 'Η μπάρα ανοίγει μόνο με κέρμα.', why: 'Περνάς τη γέφυρα.', parts: [{ text: 'Ένα βέλος', done: true }, { text: 'Άλλο ένα', done: false }] });
  assert.equal(html.match(/<article/g).length, 2); assert.match(html, /<article class="old"><h3>Ακτή · πριν<\/h3>/);
  assert.match(html, /Από εδώ και κάτω: αυτή τη φορά/);
  assert.equal(html.match(/class="task"/g).length, 4, 'once in the old one, at the top of the new one, when it changes, and at the foot');
  assert.match(html, /<b>Φύλακας<\/b><span>Βάλε το q<sub>0<\/sub>\.<\/span>/, 'mathematics as everywhere');
  assert.match(html, /class="line thought"><span>Τι είναι αυτό;/); assert.match(html, /class="line mine"><b>Εσύ<\/b><span>&lt;b&gt;Ναι&lt;\/b&gt;/, 'nothing that was said can become HTML');
  assert.match(html, /class="wanted">.*Φτιάξε τη μηχανή.*class="want">Η μπάρα.*<li class="done">Ένα βέλος<\/li><li>Άλλο ένα<\/li>.*<b>Γιατί<\/b> Περνάς/s);
  assert.match(roll([], null), /Δεν έχει μιλήσει κανείς ακόμα/);
});

/* ---------- The talk box turns back ---------- */
function talking(t, settings = { talk: 'press' }) {
  t.mock.timers.enable({ apis: ['setTimeout', 'Date'] });
  t.mock.method(performance, 'now', () => Date.now());
  const who = el(), name = who.appendChild(el()), text = el(), old = el(), where = el(), root = { dataset: {} }, live = {}, lines = [];
  const box = el({ querySelector: q => ({ '.who b': name, '.who': who, '.text': text, '.old': old, '.prev b': where })[q] ?? null });
  const speech = createSpeech(box, live, { letter() {}, settings }, root, null, l => { lines.push({ who: l.who ?? '', text: l.text }); return { lines }; });
  return { speech, box, name, text, old, where, root, live };
}
const A = { who: 'Γιαγιά', voice: 'granny', text: 'Έλα, παιδί μου.' }, B = { who: 'Γιαγιά', voice: 'granny', text: 'Σου έφερα την τσάντα σου.' }, C = { voice: 'thought', text: 'Βαριά είναι.' };

test('the box goes back to the lines before and forward again, says where one is, and the line that is being said waits', t => {
  const s = talking(t);
  s.speech.say(A); assert.equal(s.speech.turn(-1), false, 'the first line has nothing before it'); assert.ok(!s.box.classList.contains('prior'));
  s.speech.say(B); assert.ok(s.box.classList.contains('prior') && s.speech.prior);
  t.mock.timers.tick(200); assert.ok(s.speech.typing);
  assert.equal(s.speech.turn(-1), true);
  assert.deepEqual([s.speech.back, s.box.classList.contains('back'), s.old.innerHTML, s.where.textContent, s.name.textContent], [true, true, 'Έλα, παιδί μου.', '1 από 2', 'Γιαγιά']);
  assert.match(s.live.textContent, /^Πριν, 1 από 2\. Γιαγιά: Έλα/);
  t.mock.timers.tick(5000); assert.ok(s.speech.typing && s.speech.saying, 'not a letter more was written meanwhile');
  assert.equal(s.speech.turn(-1), false, 'no further back'); assert.ok(!s.speech.prior);
  assert.equal(s.speech.turn(1), true); assert.deepEqual([s.speech.back, s.where.textContent], [false, 'πίσω']);
  assert.equal(s.speech.turn(1), false, 'forward ends at the line that is being said: it never sends that one away');
  t.mock.timers.tick(5000); assert.ok(!s.speech.typing && s.speech.waiting, 'and now it is written to the end, and waits for E');
  s.speech.say(C); s.speech.turn(-1); s.speech.turn(-1);
  assert.deepEqual([s.where.textContent, s.box.classList.contains('thought'), s.root.dataset.talk], ['1 από 3', false, 'said'], 'a thought that looks back at what was said shows a name');
  s.speech.turn(1); s.speech.turn(1); assert.deepEqual([s.box.classList.contains('thought'), s.root.dataset.talk, s.speech.back], [true, 'thought', false]);
  s.speech.turn(-1); s.speech.say(A); assert.ok(!s.speech.back && !s.box.classList.contains('back'), 'a new line ends the looking back');
  s.speech.turn(-1); s.speech.hush(); assert.ok(!s.speech.back && !s.speech.saying && !s.box.classList.contains('prior'));
});

test('a line that leaves by itself does not leave while an older one is read, and the menu holds it as before', t => {
  const s = talking(t, { talk: 'auto' });
  s.speech.say(A); s.speech.say(B); t.mock.timers.tick(3000); assert.ok(!s.speech.typing && s.speech.saying);
  s.speech.turn(-1); t.mock.timers.tick(60000); assert.ok(s.speech.saying, 'a minute later it is still there');
  s.speech.hold(); s.speech.turn(1); t.mock.timers.tick(60000); assert.ok(s.speech.saying, 'the menu is open: forward again does not start its clock');
  s.speech.go(); t.mock.timers.tick(60000); assert.ok(!s.speech.saying, 'and then it goes, in its own time');
});

test('a long line is not made shorter for a phone: the box gives way with smaller letters, for the rest of that conversation, and on a computer never', t => {
  const s = talking(t), rows = text => 60 + 26 * Math.ceil(text.length / 30), LONG = { who: 'Γιαγιά', voice: 'granny', text: 'Βλέπεις τις βάρκες εκεί έξω; Για να γυρίσουν, περιμένουν πρώτα να φέξει δυνατά ο φάρος, κι αυτός μόλις που φέγγει.' }, small = () => s.box.classList.contains('long');
  let now = A; Object.defineProperty(s.box, 'offsetHeight', { get: () => Math.max(rows(now.text) * (small() ? .7 : 1), parseFloat(s.box.style.minHeight) || 0) }); const say = l => { now = l; s.speech.say(l); };
  const { innerWidth, innerHeight } = globalThis; t.after(() => Object.assign(globalThis, { innerWidth, innerHeight })); Object.assign(globalThis, { innerWidth: 844, innerHeight: 390 });
  s.root.dataset.hands = 'keys'; say(LONG); assert.ok(!small() && !s.box.style.minHeight);
  s.speech.hush(); s.root.dataset.hands = 'touch'; say(A); assert.ok(!small()); say(LONG); assert.ok(small()); assert.ok(s.box.offsetHeight < 390 / 2); say(B); assert.ok(small(), 'the letters do not change back and forth');
  Object.assign(globalThis, { innerWidth: 390, innerHeight: 844 }); const upright = machine => { if (machine) s.root.dataset.machine = ''; s.box.classList.remove('long'); say(LONG); return small(); };
  assert.deepEqual([upright(false), upright(true)], [false, true], 'held upright there is room for it, but not over a machine');
});

/* ---------- The task ---------- */
function eye(x = 0, y = 1.6, z = 6) {
  const camera = new PerspectiveCamera(52, 16 / 9, .1, 200);
  camera.position.set(x, y, z); camera.lookAt(new Vector3(x, y, z - 10)); camera.updateMatrixWorld(); camera.matrixWorldInverse.copy(camera.matrixWorld).invert();
  return camera;
}
function task(room = () => true) {
  const parts = { '.now p': el(), '.now': el(), '.want': el(), '.parts': el(), '.why span': el() }, why = el(), heard = [];
  why.appendChild(parts['.why span']);
  const box = el({ querySelector: q => parts[q] ?? null, offsetWidth: 0 }), pin = el();
  pin.appendChild(el());
  const goal = createGoal(box, pin, { live: {}, sound: n => heard.push(n), pad: () => ({ left: 40, right: 40, top: 80, bottom: 60 }), room });
  return { goal, box, heard, ...parts, why, at: (x, z) => goal.place(eye(), 1280, 720, 0, { x, y: 0, z }) };
}
const WANT = 'Η μπάρα ανοίγει μόνο όταν πέσει κέρμα. Αν κάποιος σπρώξει χωρίς κέρμα, ο συναγερμός δεν σβήνει ποτέ.', MACHINE = { x: 0, y: 1, z: -30 };

test('the task is one sentence until there is more to it: then it opens where the thing is and folds when the player walks away', () => {
  const t = task();
  t.at(0, 0); t.goal.put('Πήγαινε στην πόρτα', MACHINE);
  assert.deepEqual([t.goal.more, t.goal.open, t.goal.toggle(), t.box.classList.contains('more')], [false, false, false, false], 'a sentence alone has nothing to open');
  t.goal.put('Πήγαινε στο διόδιο', MACHINE, { want: WANT, why: 'Περνάς τη γέφυρα.' });
  assert.deepEqual([t.goal.more, t.goal.open, t['.want'].innerHTML, t['.why span'].innerHTML, t['.want'].hidden, t.why.hidden], [true, false, WANT, 'Περνάς τη γέφυρα.', false, false], '30 m away it stays small');
  t.at(0, -18); assert.equal(t.goal.open, false); t.at(0, -22); assert.equal(t.goal.open, true, '8 m from it');
  assert.ok(t.box.classList.contains('open') && t['.now'].attrs['aria-expanded'] === 'true');
  t.at(0, -18); assert.equal(t.goal.open, true, 'a step back does not fold it'); t.at(0, -16); assert.equal(t.goal.open, false, '14 m away it does');
  assert.equal(t.goal.put('Πήγαινε στο διόδιο', MACHINE, { want: WANT, why: 'Περνάς τη γέφυρα.' }), false, 'said again every frame, it is no news');
  assert.deepEqual(t.heard, ['goal', 'goal']);
});

test('the player opens and closes it himself, and his word stands until he comes to the thing, leaves it, or gets another task', () => {
  const t = task();
  t.at(0, 0); t.goal.put('Πήγαινε στο διόδιο', MACHINE, { want: WANT });
  assert.equal(t.goal.toggle(), true); assert.equal(t.goal.open, true, 'opened far away'); t.at(0, -5); assert.equal(t.goal.open, true);
  t.at(0, -25); assert.equal(t.goal.open, true, 'at the thing it is open anyway');
  t.goal.toggle(); t.at(0, -26); assert.equal(t.goal.open, false, 'closed at the machine: it stays closed there');
  t.goal.put('Βάλε το βέλος του a', MACHINE, { want: WANT }); t.at(0, -26); assert.equal(t.goal.open, false, 'the next step of the same task does not open it again');
  t.at(0, 0); t.at(0, -25); assert.equal(t.goal.open, true, 'away and back: open again');
  t.goal.toggle(); t.goal.put('Βάλε το βέλος του a', MACHINE, { want: 'Άλλο θέλει τώρα.' }); assert.equal(t.goal.open, true, 'another task is shown, whatever he did to the last one');
  t.goal.put(null); assert.deepEqual([t.goal.open, t.goal.more, t.box.hidden], [false, false, true]);
});

test('whatever begins at the machine folds the card, also when the player had opened it, and over a machine it never opens by itself', () => {
  let why = true;
  const t = task(() => why);
  t.at(0, -25); t.goal.put('Πήγαινε στο διόδιο', MACHINE, { want: WANT }); assert.equal(t.goal.open, true);
  for (const now of ['machine', 'talk', 'panel', 'exam']) {
    why = now; t.at(0, -25); assert.equal(t.goal.open, false, `${now}: folded`);
    t.at(0, -26); t.goal.put('Και μετά αυτό', MACHINE, { want: `Άλλο: ${now}.` }); assert.equal(t.goal.open, false, `${now}: another task does not open it either`);
    t.goal.toggle(); assert.equal(t.goal.open, true, 'he can open it himself'); t.at(0, -26); assert.equal(t.goal.open, true, 'and it stays open as long as nothing else begins');
  }
  why = true; t.at(0, -26); assert.equal(t.goal.open, true);
});

test('a task without a place opens where it was given, and the pieces that are left stand in it', () => {
  const t = task();
  t.at(4, 4); t.goal.put('Φτιάξε τη μηχανή', null, { want: WANT, parts: ['Το βέλος του a', { text: 'Το βέλος του b', done: true }] });
  assert.equal(t.goal.open, true); t.at(8, 4); assert.equal(t.goal.open, true); t.at(20, 4); assert.equal(t.goal.open, false, 'he walked off');
  assert.equal(t['.parts'].innerHTML, '<li>Το βέλος του a</li><li class="done">Το βέλος του b</li>'); assert.deepEqual(t.goal.parts, [{ text: 'Το βέλος του a', done: false }, { text: 'Το βέλος του b', done: true }]);
  t.goal.put('Φτιάξε τη μηχανή', null, { want: WANT, parts: [{ text: 'Το βέλος του a', done: true }, { text: 'Το βέλος του b', done: true }] });
  assert.equal(t['.parts'].innerHTML, '<li class="done">Το βέλος του a</li><li class="done">Το βέλος του b</li>');
  const low = task(() => false); low.at(0, 0); low.goal.put('Φτιάξε τη μηχανή', null, { want: WANT });
  assert.equal(low.goal.open, false, 'where there is no room it does not open by itself'); low.goal.toggle(); assert.equal(low.goal.open, true, 'but the player can open it');
});

/* ---------- Who talks ---------- */
test('whoever talks gets a mark when he is far or out of the picture, and then the name says which way and how far', () => {
  const pin = el(), far = el(), way = far.appendChild(el()), metres = el();
  pin.appendChild(el()); far.querySelector = q => q === 'i' ? way : metres; far.hidden = true;
  const voice = createVoice(pin, far, { pad: () => ({ left: 40, right: 40, top: 80, bottom: 60 }) }), camera = eye(), me = { x: 0, y: 0, z: 3 };
  const see = at => { voice.put(at); voice.place(camera, 1280, 720, 0, me); return [voice.mark, far.hidden, metres.textContent]; };
  assert.deepEqual(see({ x: 1, y: 2, z: 0 }), [null, true, ''], 'close by and in the picture: nothing');
  assert.deepEqual(see({ x: 1, y: 2, z: -12 }).slice(0, 2), ['seen', true], '15 m ahead: a mark over his head, and the name has nothing to add');
  assert.deepEqual(see({ x: 0, y: 2, z: 17 }), ['edge', false, '14 μ.'], 'behind the camera');
  assert.equal(way.style.transform, 'rotate(90deg)', 'the arrow points down: turn round');
  assert.deepEqual(see({ x: 30, y: 2, z: 3 }).slice(0, 2), ['edge', false]); assert.equal(way.style.transform, 'rotate(0deg)', 'to the right');
  assert.deepEqual(see(null), [null, true, '30 μ.'].slice(0, 2).concat(metres.textContent), 'the line is over');
  assert.ok(pin.classList.contains('off'));
});

test('the mark goes by what the picture shows: small in it or behind something he has one, however near the player he stands', () => {
  const pin = el(), far = el(), way = far.appendChild(el()), metres = el();
  pin.appendChild(el()); far.querySelector = q => q === 'i' ? way : metres; far.hidden = true;
  const voice = createVoice(pin, far, { pad: () => ({ left: 40, right: 40, top: 80, bottom: 60 }) });
  /* A machine films from far away: the player and whoever talks stand side by side, 16 m from the lens. */
  voice.put({ x: 1, y: 2, z: -10 }); voice.place(eye(), 1280, 720, 0, { x: 0, y: 0, z: -9 });
  assert.deepEqual([voice.mark, far.hidden], ['seen', true], 'two steps from the player, a few pixels tall: he has the mark');
  /* Three steps from the lens, and a post between the two. */
  const post = { solids: [circle(0, 4.5, .15, 0, 4)] }, open = { solids: [circle(3, 4.5, .15, 0, 4), circle(0, 2.7, .3, 0, 1.6, { tag: 'actor' })] }, me = { x: 1, y: 0, z: 4 };
  voice.put({ x: 0, y: 2, z: 3 }); voice.place(eye(), 1280, 720, 0, me, open); assert.equal(voice.mark, null, 'near and free: none, and he does not hide himself');
  voice.put({ x: 0, y: 2, z: 3 }); voice.place(eye(), 1280, 720, 0, me, post); assert.equal(voice.mark, 'seen', 'behind a post: the mark says that is him');
});

test('the words over his head are heard like any other: every letter in his own voice, in the time of the box, his mouth moving as long as he says them', async t => {
  const { calls } = await import('../src/ui/speech.js'); t.mock.timers.enable({ apis: ['setTimeout'] });
  const pass = ms => { for (let i = 0; i < ms; i += 4) t.mock.timers.tick(4); };   /* a timer that is set inside another waits for the next tick */
  const heard = [], mouth = []; let busy = false; const c = calls((l, v) => heard.push([l, v]), () => busy), voice = { like: 'x' };
  const line = 'Ωχ, το aab είναι λάθος! Πώς;'; c.say({ voice, text: line, mouth: on => mouth.push(on) });
  assert.deepEqual([heard.length, mouth], [1, [true]]); pass(36 * 3); assert.ok(heard.length > 1 && heard.length < 6, 'not all at once');
  pass(3000); assert.equal(heard.map(h => h[0]).join(''), line); assert.ok(heard.every(h => h[1] === voice)); assert.deepEqual(mouth, [true, false]);
  /* Another call takes the place of the first, an empty one ends it, and what the box says goes before both. */
  heard.length = 0; c.say({ voice, text: 'ααααααααα' }); pass(80); c.say({ voice, text: 'ββ' }); pass(3000); assert.match(heard.map(h => h[0]).join(''), /^α{1,4}ββ$/);
  heard.length = 0; c.say({ voice, text: 'γγγγγγ' }); c.say({ text: '' }); pass(3000); assert.equal(heard.length, 1);
  busy = true; heard.length = 0; c.say({ voice, text: 'δδδ' }); busy = false; c.say({ text: 'a sheet that nobody says' }); pass(3000); assert.equal(heard.length, 0);
});

test('every call of the maker says whose voice it is, in all three puzzles', () => {
  for (const f of ['duel/index.js', 'station/speech.js', 'cuckoo/screen.js']) {
    const s = readFileSync(new URL('../src/trials/' + f, import.meta.url), 'utf8'), all = s.match(/ui\.wrote\?\.\(\{[^}]*\}\)/g) ?? [];
    assert.ok(all.some(w => /voice:\s*maker\.voice/.test(w) && /mouth:\s*maker\.calls/.test(w)), f); assert.ok(all.every(w => /voice:/.test(w) || /text:\s*''/.test(w)), f);
  }
});
