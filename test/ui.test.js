/* The parts of the interface that are only logic: mathematics as HTML and as spoken words, where a label goes, how big it is
   and what hides it, who may answer a question and when, and the two papers of the notebook. */
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import { PerspectiveCamera, Vector3 } from 'three';
import { box, circle } from '../src/engine/physics.js';
import { createAsk } from '../src/ui/ask.js';
import { glued, maths, plain, signs } from '../src/ui/maths.js';
import { aim, createGoal } from '../src/ui/goal.js';
import { blocked, createLabels, LIMIT, looks, project, step, strange } from '../src/ui/labels.js';
import { asked, day, fell, first, many, mark, notes, progress, tally } from '../src/ui/sheet.js';

const bare = html => html.replace(/<svg.*?<\/svg>/g, '§');

test('below and above the line: one sign, a whole number, or what is inside braces', () => {
  assert.equal(maths('q_0'), 'q<sub>0</sub>');
  assert.equal(maths('q_12a'), 'q<sub>12</sub>a');
  assert.equal(maths('a^nb^n'), 'a<sup>n</sup>b<sup>n</sup>');
  assert.equal(maths('a_{12}^{n+1}'), 'a<sub>12</sub><sup>n+1</sup>');
  assert.equal(maths('L_{perm}'), 'L<sub>perm</sub>');
  assert.equal(maths('q₀ aⁿ wᴿ'), 'q<sub>0</sub> a<sup>n</sup> w<sup>R</sup>', 'the small signs of Unicode are set the same way');
  assert.equal(maths('(abb)^R = bba'), '(abb)<sup>R</sup> = bba');
});

test('a _ or ^ that is not mathematics stays as it is, and so do the braces of a set', () => {
  for (const t of ['x _ y ^ z', '_a', 'a_', 'L = { a, b }', '^']) assert.equal(maths(t), t);
  assert.equal(maths('L = { a^nb^n : n ≥ 0 }'), 'L = { a<sup>n</sup>b<sup>n</sup> : n ≥ 0 }');
});

test('the bar of the complement and the line under the head', () => {
  assert.equal(maths('L̅'), '<u class="m-bar">L</u>');
  assert.equal(maths('L̅_1 ∩ L_2'), '<u class="m-bar">L</u><sub>1</sub> ∩ L<sub>2</sub>');
  assert.equal(maths('¯{L_1 ∪ L_2}'), '<u class="m-bar">L<sub>1</sub> ∪ L<sub>2</sub></u>');
  assert.equal(maths('¯{L̅_1 ∪ L̅_2}'), '<u class="m-bar"><u class="m-bar">L</u><sub>1</sub> ∪ <u class="m-bar">L</u><sub>2</sub></u>', 'a bar over a bar: without the inner ones it says something false');
  assert.equal(maths('A̅B̅'), '<u class="m-bar">A</u><u class="m-bar">B</u>', 'two bars side by side are not one over both');
  assert.equal(maths('ab̲a'), 'a<u class="m-head">b</u>a');
});

test('⟨ ⟩ ▷ ⊔ are drawn, and a word with one of them is never cut by the end of a line', () => {
  assert.equal(bare(maths('⟨⟨M⟩⟩')), '<span class="m-w">§§M§§</span>');
  assert.equal(bare(maths('≪M≫')), bare(maths('⟨⟨M⟩⟩')), 'as the notes of the course write it');
  assert.equal(bare(maths('(s, ▷⊔̲w)')), '(s, <span class="m-w">§<u class="m-head">§</u>w)</span>');
  assert.equal(bare(maths('το ▷ και')), 'το § και', 'alone it needs no glue');
  assert.deepEqual(glued(signs('a ▷b c')), [0, 0, 1, 1, 0, 0]);
  assert.ok(maths('▷').includes('aria-label="αρχή της ταινίας"'), 'a picture has a name for a screen reader');
});

test('nothing a text carries can become HTML', () => {
  assert.equal(maths('<img src=x onerror=alert(1)> & "q"'), '&lt;img src=x onerror=alert(1)&gt; &amp; &quot;q&quot;');
  assert.equal(maths('a^<b>'), 'a<sup>&lt;</sup>b&gt;');
  assert.equal(maths(null), '');
  assert.equal(maths(7), '7');
});

test('the same text as words, for a screen reader', () => {
  assert.equal(plain('q_0 ∈ F'), 'q 0 ανήκει στο F');
  assert.equal(plain('a^nb^n'), 'a στην n b στην n');
  assert.equal(plain('w^R'), 'w ανάποδα');
  assert.equal(plain('L^*'), 'L αστέρι');
  assert.equal(plain('bab ∈ L̅'), 'bab ανήκει στο συμπλήρωμα του L');
  assert.equal(plain('¯{A̅ ∪ B̅}'), 'συμπλήρωμα του συμπληρώματος του A ένωση συμπλήρωμα του B');
  assert.equal(plain('⟨⟨M⟩⟩⟨⟨w⟩⟩'), 'κωδικοποίηση του M κωδικοποίηση του w');
  assert.equal(plain('▷ab⊔'), 'αρχή της ταινίας ab κενό');
  assert.equal(plain('Δεν περνάει κανείς.'), 'Δεν περνάει κανείς.');
});

test('a label is where three.js says the point is, and hidden behind the camera', () => {
  const camera = new PerspectiveCamera(52, 16 / 9, .1, 200), p = {};
  camera.rotation.order = 'YXZ'; camera.position.set(3, 4, -6); camera.rotation.set(-.4, 2.6, 0);
  camera.updateMatrixWorld();
  const view = camera.matrixWorldInverse.elements, lens = camera.projectionMatrix.elements;
  let front = 0;
  for (let i = 0; i < 200; i++) {
    const at = new Vector3(Math.sin(i) * 9, Math.cos(i * 1.7) * 3, Math.sin(i * 2.3) * 9), d = at.distanceTo(camera.position), ahead = at.clone().applyMatrix4(camera.matrixWorldInverse).z < -1e-3;
    project(view, lens, at.x, at.y, at.z, p);
    assert.equal(p.front, ahead, `point ${i}`);
    assert.ok(Math.abs(p.d - d) < 1e-9);
    if (!ahead) continue;
    front++;
    const want = at.clone().project(camera);
    assert.ok(Math.abs(p.x - want.x) < 1e-6 && Math.abs(p.y - want.y) < 1e-6, `point ${i}: ${p.x}, ${p.y} and not ${want.x}, ${want.y}`);
  }
  assert.ok(front > 20 && front < 180, `the test looked both ways: ${front} of 200 in front`);
});

test('a label gets smaller with distance in a few steps, and does not flicker between two of them', () => {
  assert.equal(step(1), 0); assert.equal(step(6), 0); assert.equal(step(60), 4);
  let was = -1, changes = 0, down = [];
  for (let d = 2; d < 30; d += .01) { const s = step(d, was); if (s !== was) { changes++; down.push(s); } was = s; }
  assert.deepEqual(down, [0, 1, 2, 3, 4]);
  /* Walking back and forth over the place where it changed does not change it again. */
  const edge = (() => { let w = 0; for (let d = 6; ; d += .01) { const s = step(d, w); if (s !== w) return d; w = s; } })();
  let s = step(edge, 0);
  for (let i = 0; i < 50; i++) { const next = step(edge + (i % 2 ? .15 : -.15), s); assert.equal(next, s); s = next; }
  assert.equal(changes, 5);
  assert.equal(LIMIT, 60);
});

test('look(): a kind replaces the look, anything else changes only what stands beside the kind', () => {
  assert.equal(looks('plain', 'state hot'), 'state hot');
  assert.equal(looks('state hot', 'good'), 'state good');
  assert.equal(looks('state hot', 'final'), 'final');
  assert.equal(looks('letter hot', ''), 'letter');
  assert.equal(looks('plain', undefined), 'plain');
});

/* ---------- Labels and what stands in front of them ---------- */
/* Just enough of a page for a label: a box with classes and a style. */
function page() {
  const el = () => { const names = new Set(), e = { style: {}, children: [], innerHTML: '', gone: false,
    classList: { add: (...n) => n.forEach(x => names.add(x)), remove: (...n) => n.forEach(x => names.delete(x)), contains: n => names.has(n),
      toggle: (n, yes) => { yes ? names.add(n) : names.delete(n); }, replace: (a, b) => names.delete(a) && !!names.add(b) },
    set className(v) { names.clear(); for (const n of String(v).split(/\s+/).filter(Boolean)) names.add(n); }, get className() { return [...names].join(' '); },
    appendChild(c) { e.children.push(c); return c; }, append(c) { e.children.push(c); }, remove() { e.gone = true; } }; return e; };
  globalThis.document = { createElement: el };
  return el();
}
/* A camera at the height of a head, 6 m south of the middle, looking north. */
function eye(x = 0, y = 1.6, z = 6) {
  const camera = new PerspectiveCamera(52, 16 / 9, .1, 200);
  camera.position.set(x, y, z); camera.lookAt(x, y, z - 10); camera.updateMatrixWorld();
  return camera;
}
const frames = (labels, camera, world, n = 3) => { for (let i = 0; i < n; i++) labels.place(camera, 1280, 720, 1, world); };
/** Whatever console.warn says while fn runs. */
function warnings(fn) {
  const was = console.warn, heard = [];
  console.warn = (...a) => heard.push(a.join(' '));
  try { fn(); } finally { console.warn = was; }
  return heard;
}

test('something solid between the eye and a point: a wall, not what the camera goes through, not what the point is written on', () => {
  const wall = box(-3, 3, 0, .3, 0, 3), see = (solids, x, y, z) => !blocked(solids, 0, 1.6, 6, x, y, z);
  assert.ok(!see([wall], 0, 1, -2), 'behind the wall');
  assert.ok(see([wall], 0, 1, 2), 'in front of it');
  assert.ok(see([wall], 0, 1, .3) && see([wall], 0, 1, .32) && see([wall], 0, 1, .15), 'on its face, a little before it, and inside it');
  assert.ok(see([wall], 5, 1, -2), 'past its end');
  assert.ok(see([wall], 0, 3.4, -.2) && !blocked([wall], 0, 6, 6, 0, 3.6, -2), 'over its top');
  assert.ok(see([box(-3, 3, 0, .3, 0, 3, { cam: false })], 0, 1, -2) && see([box(-3, 3, 0, .3, 0, 3, { veil: true })], 0, 1, -2), 'the camera goes through these, so they hide nothing');
  assert.ok(!see([box(-3, 3, 0, .3, 0, 3, { cam: false, hides: true })], 0, 1, -2), 'unless it says so: a board in the air');
  assert.ok(!see([circle(0, 2, .6, 0, 3)], 0, 1, -2) && see([circle(0, 2, .6, 0, 3)], 2, 1, -2) && see([circle(0, 2, .6, 0, 3)], 0, 1, 2), 'a round pillar');
  assert.ok(!blocked([wall], 0, 1.6, 6, 0, 1.6, 6), 'the eye itself');
  /* A room: nothing inside it is hidden from inside it, everything is from outside. */
  const room = [box(-4, 4, -4.3, -4, 0, 3), box(-4, 4, 4, 4.3, 0, 3), box(-4.3, -4, -4, 4, 0, 3), box(4, 4.3, -4, 4, 0, 3)];
  for (let i = 0; i < 40; i++) {
    const x = Math.sin(i * 1.3) * 3.6, z = Math.cos(i * 2.1) * 3.6, y = .2 + (i % 5) * .6;
    assert.ok(!blocked(room, Math.cos(i) * 3.5, 1.6, Math.sin(i * .7) * 3.5, x, y, z), `inside, point ${i}`);
    assert.ok(blocked(room, 9 * Math.cos(i), 1.6, 9 * Math.sin(i), x, y, z), `from outside, point ${i}`);
  }
});

test('a label behind a wall is not shown, and comes back when the wall goes', () => {
  const labels = createLabels(page()), camera = eye(), gate = box(-3, 3, 0, .3, 0, 3), world = { solids: [gate] };
  labels.add({ text: 'q_0', at: { x: 0, y: 1, z: -2 }, look: 'state' });
  labels.add({ text: 'εδώ', at: { x: 1, y: 1, z: 3 } });
  labels.add({ text: 'ΕΞΟΔΟΣ', at: { x: -1, y: 1, z: -2 }, through: true });
  frames(labels, camera, world);
  assert.equal(labels.count, 2, 'the one behind the gate is hidden, the one marked `through` is not');
  world.solids.length = 0;
  frames(labels, camera, world);
  assert.equal(labels.count, 3, 'the gate has opened');
  world.solids.push(gate);
  frames(labels, camera, world);
  assert.equal(labels.count, 2, 'and shut again');
  frames(labels, camera, null);
  assert.equal(labels.count, 3, 'without a world everything is seen through everything');
});

test('sixty labels behind walls are all looked at within a few frames, in turn', () => {
  const labels = createLabels(page()), camera = eye(), wall = box(-30, 30, 0, .3, 0, 3), world = { solids: [wall] };
  for (let i = 0; i < 50; i++) labels.add({ text: 'x' + i, at: { x: (i % 10 - 4.5) * .5, y: .4 + (i / 10 | 0) * .4, z: -2 }, far: 30 });
  labels.place(camera, 1280, 720, 1, world);
  assert.equal(labels.count, 0, 'none is shown before it has been looked at');
  world.solids.length = 0;
  frames(labels, camera, world, 12);
  assert.equal(labels.count, 50);
  world.solids.push(wall);
  frames(labels, camera, world, 12);
  assert.equal(labels.count, 0);
});

test('a label is easily switched off: when, show(false), and null from at', () => {
  const labels = createLabels(page()), camera = eye();
  let near = false, there = true;
  const a = labels.add({ text: 'a', at: { x: 0, y: 1, z: 0 }, when: () => near }), b = labels.add({ text: 'b', at: { x: 1, y: 1, z: 0 } });
  labels.add({ text: 'c', at: o => there ? (o.x = -1, o.y = 1, o.z = 0, o) : null });
  frames(labels, camera); assert.equal(labels.count, 2);
  near = true; frames(labels, camera); assert.equal(labels.count, 3);
  assert.equal(b.show(false), b); frames(labels, camera); assert.equal(labels.count, 2);
  b.show(); there = false; frames(labels, camera); assert.equal(labels.count, 2);
  a.remove(); frames(labels, camera); assert.equal(labels.count, 1);
});

test('a misspelled look and a label without a place are said, once', () => {
  assert.deepEqual(strange('state hot'), []); assert.deepEqual(strange('speech down'), []); assert.deepEqual(strange('slate two dark'), []);
  assert.deepEqual(strange('stat'), ['stat']); assert.deepEqual(strange('letter hott'), ['hott']); assert.deepEqual(strange(undefined), []);
  const labels = createLabels(page()), camera = eye();
  const said = warnings(() => {
    const l = labels.add({ text: 'πρώτη', at: { x: 0, y: 1, z: 0 }, look: 'stat' });
    labels.add({ text: 'πρώτη', at: { x: 0, y: 1, z: 0 }, look: 'stat' });
    l.look('hott'); l.look('hot');
    labels.add({ text: 'χωρίς', look: 'plain' });
    labels.add({ text: 'μισή', at: { x: 1, z: 2 } });
    labels.add({ text: 'ξεχασμένη', at: o => { o.x = 1; } });
    labels.add({ text: 'κρυμμένη', at: () => null });
    frames(labels, camera, null, 5);
  });
  assert.equal(said.length, 5, said.join('\n'));
  assert.match(said[0], /There is no look stat .*There are: plain state final letter speech slate, and hot dim good bad/);
  assert.match(said[1], /no look hott/);
  assert.ok(said.some(t => /«χωρίς» has no at/.test(t)) && said.some(t => /«ξεχασμένη» has no at/.test(t)) && said.some(t => /«μισή» has an at without numbers/.test(t)));
  assert.equal(labels.count, 2, 'the misspelled ones are still shown, as plain labels');
});

test('in a label and in a slip, only its own box is styled: the spans of ⟨M⟩ inside it are words', () => {
  assert.match(maths('⟨M⟩ ∈ L_u'), /^<span class="m-w">/, 'mathematics does put a span inside');
  const css = readFileSync(new URL('../src/ui/play.css', import.meta.url), 'utf8').replace(/\/\*[^]*?\*\//g, '');
  const loose = [...css.matchAll(/([^{}]+)\{/g)].flatMap(m => m[1].split(',')).map(s => s.trim()).filter(s => /\.(label|toast|bag)\b/.test(s) && /(^|[^>\s])\s+span\b/.test(s));
  assert.deepEqual(loose, [], 'write `>span`, so that nothing mathematics adds is caught');
  assert.ok(/\.label>span\{/.test(css) && /\.toast p>span\{/.test(css));
});

test('a letter of a word that has been read, and the one that is due, belong to whoever shows the word: no style sheet gives these two names a look of its own', () => {
  /* The red button of the book on the start screen was called `read` too, and every letter that had been read became a red button. */
  const dir = new URL('../src/', import.meta.url), files = ['ui', 'book'].flatMap(d => readdirSync(new URL(`${d}/`, dir)).filter(f => f.endsWith('.css')).map(f => `${d}/${f}`)); assert.ok(files.length > 6);
  for (const f of files) {
    const css = readFileSync(new URL(f, dir), 'utf8').replace(/\/\*[^]*?\*\//g, ''), all = [...css.matchAll(/([^{}@;]+)\{/g)].flatMap(m => m[1].split(/,(?![^(]*\))/)).map(s => s.replace(/:where\([^)]*\)|#ui|\[[^\]]*\]/g, '').trim());
    assert.deepEqual(all.filter(s => /^(b|i|a|span)?\.(read|at)\b/.test(s)), [], f);
  }
});

/* ---------- The goal ---------- */
const PAD = { left: 40, right: 40, top: 80, bottom: 60 };
test('the arrow of the goal stands on its point, and at the edge of the screen on the side one has to turn to', () => {
  const camera = eye(), view = camera.matrixWorldInverse.elements, lens = camera.projectionMatrix.elements, at = (x, y, z) => aim(view, lens, x, y, z, 1280, 720, PAD, {});
  const ahead = at(0, 1.6, 0);
  assert.deepEqual([ahead.edge, Math.round(ahead.x), Math.round(ahead.y)], [false, 640, 360], 'straight ahead is the middle of the picture');
  const want = new Vector3(1, 2, 0).project(camera), seen = at(1, 2, 0);
  assert.ok(!seen.edge && Math.abs(seen.x - (want.x + 1) * 640) < 1e-6 && Math.abs(seen.y - (1 - want.y) * 360) < 1e-6, 'where three.js says');
  const right = at(30, 1.6, 0), left = at(-30, 1.6, 0), up = at(0, 40, 0);
  assert.ok(right.edge && right.x === 1240 && Math.abs(right.turn) < .2, 'far to the right: on the right edge, pointing right');
  assert.ok(left.edge && left.x === 40 && Math.abs(Math.abs(left.turn) - Math.PI) < .2);
  assert.ok(up.edge && up.y === 80 && Math.abs(up.turn + Math.PI / 2) < .2, 'above: under the row of the goal itself, pointing up');
  /* Behind the camera a picture would show it mirrored. The arrow says which way to turn, and never «look at the sky». */
  const back = at(3, 1.6, 20), over = at(-3, 9, 20), straight = at(0, 1.6, 20);
  assert.ok(back.edge && back.x > 900 && back.y >= 360, `behind and to the right: ${back.x}, ${back.y}`);
  assert.ok(over.edge && over.x < 400 && over.y >= 360, 'behind, to the left and high up: still left and not up');
  assert.ok(straight.edge && straight.y === 660 && Math.abs(straight.x - 640) < 1, 'straight behind: at the bottom, «turn round»');
  for (let i = 0; i < 300; i++) { const p = at(Math.sin(i) * 40, Math.cos(i * 1.7) * 20, Math.sin(i * 2.3) * 40); assert.ok(p.x >= 40 - 1e-6 && p.x <= 1240 + 1e-6 && p.y >= 80 - 1e-6 && p.y <= 660 + 1e-6 && Number.isFinite(p.turn), `point ${i} is on the screen`); }
});

test('the arrow stands on the thing itself down to the last pixels of the picture, and not over it on the edge', () => {
  const camera = eye(), view = camera.matrixWorldInverse.elements, lens = camera.projectionMatrix.elements, low = { x: 0, y: -.9, z: 0 }, RIM = { left: 18, right: 18, top: 44, bottom: 6 };
  const over = aim(view, lens, low.x, low.y, low.z, 1280, 720, PAD, {}), on = aim(view, lens, low.x, low.y, low.z, 1280, 720, PAD, {}, RIM), want = (1 - new Vector3(low.x, low.y, low.z).project(camera).y) * 360;
  assert.ok(want > 660 && want < 714, `it is low in the picture: ${want}`); assert.ok(over.edge, 'with the room of the edge it would point past it'); assert.ok(!on.edge && Math.abs(on.y - want) < 1e-6, 'and it stands on it');
});

test('under a box there is no arrow: over the thing it is gone, and at the edge it stands beside the box, never off the screen', () => {
  const box = page(), words = box.appendChild(page()), pin = page(), camera = eye(); pin.firstChild = pin.appendChild(page()); box.querySelector = q => q === '.now p' ? words : null;
  let boxes = [], slips = []; const over = (all, l, t, r, b) => all.some(o => l < o[2] && r > o[0] && t < o[3] && b > o[1]), covered = (...at) => over(boxes, ...at) || over(slips, ...at) && 'slip', goal = createGoal(box, pin, { pad: () => PAD, covered }), at = () => pin.style.transform.match(/-?\d+/g).slice(1, 3).map(Number);
  goal.put('Πήγαινε στην πόρτα', { x: 0, y: 1.6, z: 0 }); goal.place(camera, 1280, 720, 0); assert.equal(goal.mark, 'seen');
  boxes = [[560, 300, 720, 350]]; goal.place(camera, 1280, 720, 0); assert.deepEqual([goal.mark, pin.classList.contains('off')], [null, true], 'what is said lies over it');
  boxes = []; goal.place(camera, 1280, 720, 0); assert.equal(goal.mark, 'seen', 'and it comes back');
  goal.put('Πήγαινε στην πόρτα', { x: 30, y: 1.6, z: 0 }); goal.place(camera, 1280, 720, 0); const [x, y] = at(); assert.deepEqual([goal.mark, x], ['edge', 1240]);
  boxes = [[1200, y - 60, 1280, y + 30]]; goal.place(camera, 1280, 720, 0); const [x2, y2] = at(); assert.ok(goal.mark === 'edge' && x2 === 1240 && !covered(x2 - 18, y2 - 18, x2 + 18, y2 + 18) && y2 !== y, `beside it: ${y} to ${y2}`);
  boxes = [[1200, 60, 1280, 720]]; goal.place(camera, 1280, 720, 0); assert.equal(goal.mark, null, 'no room on the screen: none');
  /* A slip says that somebody woke up, and is gone after some seconds: meanwhile he still has to know where to go. */
  boxes = []; slips = [[1200, y - 60, 1280, y + 30]]; goal.place(camera, 1280, 720, 0); assert.ok(goal.mark === 'edge' && at()[1] === y2, 'it moves out of its way, as from any box');
  slips = [[1200, 60, 1280, 720]]; goal.place(camera, 1280, 720, 0); assert.deepEqual([goal.mark, at()[1]], ['edge', y], 'and where there is no room it stands on it'); boxes = [[1200, 60, 1280, 720]]; goal.place(camera, 1280, 720, 0); assert.equal(goal.mark, null);
  /* On the side of a phone the stick is below and the card above, and only a slip lies between them. */
  boxes = [[1200, 0, 1280, y - 90], [1200, y - 10, 1280, 720]]; slips = [[1200, y - 80, 1280, y + 10]]; goal.place(camera, 1280, 720, 0); assert.ok(goal.mark === 'edge' && at()[1] < y - 27 && at()[1] > y - 73, `between two boxes it stands on the slip: ${goal.mark}, ${at()}, ${y}`);
  boxes = []; slips = [[560, 300, 720, 350]]; goal.put('Πήγαινε στην πόρτα', { x: 0, y: 1.6, z: 0 }); goal.place(camera, 1280, 720, 0); assert.equal(goal.mark, 'seen', 'over the thing itself too');
});

test('a goal is one sentence: it moves and sounds when its words change, and only then', () => {
  const box = page(), words = box.appendChild(page()), pin = page(), arrow = pin.appendChild(page()), heard = [], live = {};
  box.querySelector = q => q === '.now p' ? words : null; pin.firstChild = arrow; Object.defineProperty(box, 'offsetWidth', { get: () => 0 });
  const goal = createGoal(box, pin, { live, sound: n => heard.push(n), pad: () => PAD }), camera = eye();
  assert.equal(goal.put('Πήγαινε στην πόρτα'), true); assert.equal(goal.put('Πήγαινε στην πόρτα'), false, 'the same words again change nothing');
  assert.deepEqual([heard, box.hidden, words.innerHTML, live.textContent, goal.text, goal.mark], [['goal'], false, 'Πήγαινε στην πόρτα', 'Τώρα: Πήγαινε στην πόρτα', 'Πήγαινε στην πόρτα', null]);
  assert.ok(box.classList.contains('new'));
  goal.place(camera, 1280, 720, 0); assert.equal(goal.mark, null, 'without a point there is no arrow');
  assert.equal(goal.put('Πήγαινε στην πόρτα', { x: 0, y: 1.6, z: 0 }), false, 'a point for the same words is no news');
  goal.place(camera, 1280, 720, 0); assert.equal(goal.mark, 'seen'); assert.match(pin.style.transform, /^translate3d\(640px,35\dpx,0\)$/);
  let there = { x: 0, y: 1.6, z: 30 };
  goal.put('Χτύπα το w = a_1', o => there && Object.assign(o, there)); goal.place(camera, 1280, 720, 0);
  assert.deepEqual([goal.mark, pin.classList.contains('edge'), heard.length], ['edge', true, 2]); assert.equal(words.innerHTML, 'Χτύπα το w = a<sub>1</sub>', 'mathematics is set as everywhere');
  there = null; goal.place(camera, 1280, 720, 0); assert.deepEqual([goal.mark, pin.classList.contains('off')], [null, true], 'a function that gives null hides it');
  assert.equal(goal.put(null), true); assert.deepEqual([box.hidden, goal.text, heard.length], [true, null, 2], 'no goal: no box, and no sound for that');
  assert.equal(live.textContent, '');
});

/* ---------- Questions ---------- */
/* ask.js with a talk box that types as slowly as the test likes, and a clock of its own. */
function asking(t) {
  const button = () => { const names = new Set(), on = {}; return { hidden: false, lastChild: {}, on, setAttribute() {}, getBoundingClientRect: () => ({ left: 0, right: 10, top: 0, bottom: 10 }),
    addEventListener: (type, fn) => { on[type] = fn; }, classList: { add: (...n) => n.forEach(x => names.add(x)), remove: (...n) => n.forEach(x => names.delete(x)), toggle: (n, yes) => { yes ? names.add(n) : names.delete(n); }, contains: n => names.has(n) } }; };
  const buttons = [1, 2, 3, 4].map(button), names = new Set(), root = { dataset: {} };
  const box = { inert: true, style: { setProperty() {} }, querySelectorAll: () => buttons, classList: { add: n => names.add(n), remove: n => names.delete(n), toggle: (n, yes) => { yes ? names.add(n) : names.delete(n); }, contains: n => names.has(n) } };
  let whole = null, typing = false;
  const speech = { say(line, o) { typing = true; whole = o.then; }, get typing() { return typing; }, finish() { if (typing) { typing = false; whole?.(); } }, hush() { typing = false; whole = null; } };
  globalThis.addEventListener ??= () => {};
  const picked = [], ask = createAsk(box, { speech, live: {}, on: { sound() {}, pick: i => picked.push(i) }, root, talk: { offsetHeight: 80 } });
  return { ask, speech, picked, buttons, shown: () => names.has('on'), cursor: () => buttons.findIndex(b => b.classList.contains('at')), typed: () => speech.finish(),
    press: (i, ms = 0) => { buttons[i].on.pointerdown({ preventDefault() {}, button: 0 }); t.mock.timers.tick(ms); return buttons[i].classList.contains('down'); } };
}
const LINE = { who: 'Ο Πορτιέρης', voice: 'guard', text: 'Η λέξη aabbb περνάει;' };

test('first the question, then the answers: nothing can be taken while the line is still being written', t => {
  t.mock.timers.enable({ apis: ['setTimeout', 'Date'] });
  const now = t.mock.method(performance, 'now', () => Date.now());
  const a = asking(t);
  let got = null;
  a.ask.ask(LINE, ['Περνάει.', 'Θέλει στοίβα.']).then(i => { got = i; });
  assert.ok(a.ask.asking && !a.shown(), 'it is asking, and the answers are not there yet');
  t.mock.timers.tick(2000);
  assert.equal(a.ask.confirm(1), false, 'a number shows the rest of the line');
  assert.ok(a.shown() && a.ask.asking && !a.picked.length);
  assert.equal(a.ask.confirm(1), true, 'and the next one answers');
  assert.deepEqual(a.picked, [1]); assert.ok(!a.ask.asking && !a.shown());
  /* Typed to the end by itself. */
  a.ask.ask(LINE, ['Ναι.', 'Όχι.', 'Ίσως.']);
  t.mock.timers.tick(3000); assert.ok(!a.shown());
  a.typed(); assert.ok(a.shown());
  /* Without a line there is nothing to wait for. */
  a.ask.ask(null, ['Ναι.', 'Όχι.']); assert.ok(a.shown());
  a.ask.cancel(); assert.ok(!a.ask.asking);
  now.mock.restore();
  return Promise.resolve().then(() => assert.equal(got, 1));
});

test('whoever presses E to get through the talk does not answer: E counts after a moment without E, or after the cursor was moved', t => {
  t.mock.timers.enable({ apis: ['setTimeout', 'Date'] });
  const now = t.mock.method(performance, 'now', () => Date.now());
  for (const per of [2, 4, 5, 6, 8]) {
    const a = asking(t);
    a.ask.ask(LINE, ['Περνάει.', 'Θέλει στοίβα.']);
    for (let i = 0; i < per * 5; i++) { assert.equal(a.ask.confirm(), false, `${per} presses a second, press ${i + 1}`); t.mock.timers.tick(1000 / per); }
    assert.ok(a.shown() && a.ask.asking && !a.picked.length, 'the first press showed the question, and none of the others answered it');
    assert.equal(a.cursor(), -1, 'no answer is marked while he keeps pressing');
    t.mock.timers.tick(700);
    assert.equal(a.cursor(), 0, 'he stopped: the first answer is marked');
    assert.equal(a.ask.confirm(), true); assert.deepEqual(a.picked, [0]);
  }
  /* Moving the cursor is reading: E counts at once. */
  const a = asking(t);
  a.ask.ask(LINE, ['Ένα.', 'Δύο.', 'Τρία.']);
  a.ask.pick(1); assert.equal(a.cursor(), -1, 'not while it types');
  a.typed(); a.ask.confirm();
  a.ask.pick(-1); assert.equal(a.cursor(), 2, 'up from nowhere is the last');
  a.ask.pick(1); assert.equal(a.cursor(), 0); a.ask.pick(1); assert.equal(a.cursor(), 1);
  assert.equal(a.ask.confirm(), true); assert.deepEqual(a.picked, [1]);
  /* The mouse and a finger wait only until the answers have stood for a moment. */
  const b = asking(t);
  b.ask.ask(LINE, ['Ένα.', 'Δύο.']);
  b.typed();
  assert.equal(b.press(1, 0), false, 'too soon');
  t.mock.timers.tick(400);
  assert.equal(b.press(1, 0), true);
  now.mock.restore();
});

const MODEL = {
  course: { code: 'Κ25', name: 'Θεωρία Υπολογισμού' }, grade: 6.44, bar: .58, seats: 12,
  saved: [{ id: 'porter', name: 'Ο Πορτιέρης', line: 'Περνάς. Σήμερα.' }],
  awards: [{ id: 'a', name: 'Πρώτη λέξη', text: 'Πέρασες μια λέξη.', got: '2026-12-21' }, { id: 'b', name: 'Αντλία', text: 'Χωρίς να χάσεις γύρο.', got: null }],
  notes: [
    { area: 'Γλώσσες', items: [{ id: 'word', name: 'Λέξη', simple: 'Γράμματα στη σειρά.', yes: 'abba', no: 'a b', formal: 'w ∈ Σ*', symbols: [['Σ*', 'όλες οι λέξεις']], asked: ['2024-06 1α'], strength: .9 }] },
    { area: 'Αυτόματα', items: [{ id: 'dfa', name: 'Ο πορτιέρης', simple: 'Θυμάται μόνο τη διάθεσή του.', formal: 'M = (K, Σ, δ, s, F)', symbols: [], asked: [], strength: .2, fresh: true }] }
  ],
  exams: [{ id: '2026-06', name: 'Ιούνιος 2026', share: .71 }, { id: '2023-09', name: 'Σεπτέμβριος 2023', share: .35 }, { id: '2023-06', name: 'Ιούνιος 2023', share: .5 }]
};

test('small words of the notebook', () => {
  assert.equal(asked('2024-06 1α'), 'Ιούν 2024 · 1α');
  assert.equal(asked('2023-09'), 'Σεπ 2023');
  assert.equal(asked('κάποτε'), 'κάποτε');
  assert.equal(asked('2021-06-1500 1β'), 'Ιούν 2021 (15:00) · 1β', 'June 2021 had two sittings');
  assert.equal(asked('2021-06-1300 4στ'), 'Ιούν 2021 (13:00) · 4στ'); assert.equal(asked('2021-06-0900'), 'Ιούν 2021 (9:00)');
  assert.equal(mark(6.44), '6,4'); assert.equal(mark(10), '10'); assert.equal(mark(-3), '0'); assert.equal(mark('x'), '0');
  assert.equal(day('2026-12-21'), '21/12/2026'); assert.equal(day(Date.UTC(2026, 0, 5, 12)), '5/1/2026');
  assert.equal(many(1, 'σημείωση', 'σημειώσεις'), '1 σημείωση'); assert.equal(many(3, 'σημείωση', 'σημειώσεις'), '3 σημειώσεις');
  assert.deepEqual(tally(MODEL), { notes: 2, fresh: 1, grade: 6.44, bar: .58 });
  assert.deepEqual(tally(null), { notes: 0, fresh: 0, grade: null, bar: 0 });
  assert.equal(first(MODEL), 1); assert.equal(first({ notes: [] }), -1); assert.equal(first(null), -1);
});

test('the crib sheet: simple words first, a case that works beside one that does not, then the exam\'s wording, its signs, and where it was asked', () => {
  const html = notes(MODEL, 0), order = ['Γράμματα στη σειρά.', 'class="yes"', 'class="no"', 'στην εξέταση το γράφουν', 'w ∈ Σ*', 'όλες οι λέξεις', 'Ιούν 2024 · 1α'].map(s => html.indexOf(s));
  assert.ok(order.every(i => i >= 0), `something is missing: ${order}`);
  assert.deepEqual(order, [...order].sort((a, b) => a - b));
  assert.ok(html.includes('aria-pressed="true"') && html.match(/data-area=/g).length === 2);
  assert.ok(!html.includes('Θυμάται'), 'only the open area is on the sheet');
  const other = notes(MODEL, 1);
  assert.ok(other.includes('Θυμάται') && other.includes('νέο!') && !other.includes('class="cases"') && !other.includes('class="asked"'), 'what an entry does not have leaves no empty box');
  assert.ok(notes(MODEL, 99).includes('Θυμάται') && notes(MODEL, -4).includes('Γράμματα'), 'an area that does not exist is the nearest one');
});

test('«έπεσε»: how often, the latest sittings, and the others one press away', () => {
  assert.deepEqual(fell(['2024-06 1α']), { n: 1, text: 'Ιούν 2024 · 1α', rest: { n: 0, text: '' } });
  assert.deepEqual(fell([]), { n: 0, text: '', rest: { n: 0, text: '' } }); assert.equal(fell(undefined).n, 0);
  assert.equal(fell(['2025-09 2β', '2026-06 3', '2026-06 4δ']).text, 'Ιούν 2026 · 3 4δ, Σεπ 2025 · 2β', 'newest first, one entry a sitting');
  assert.equal(fell(['2021-06-1300 4στ', '2021-06-1500 1β']).text, 'Ιούν 2021 (15:00) · 1β, Ιούν 2021 (13:00) · 4στ');
  const many = ['2026-06 3', '2026-06 4δ', '2025-09 2β', '2025-06 1α', '2024-09 1α', '2024-06 2α', '2023-09 2α', '2022-06 3'], f = fell(many);
  assert.equal(f.n, 8); assert.equal(f.text, 'Ιούν 2026 · 3 4δ, Σεπ 2025 · 2β, Ιούν 2025 · 1α'); assert.equal(f.rest.n, 4);
  assert.ok(f.rest.text.startsWith('Σεπ 2024 · 1α') && f.rest.text.endsWith('Ιούν 2022 · 3'));
  assert.equal(fell(many.slice(0, 5)).rest.n, 0, 'four sittings fit in the line');
  const item = asked => ({ id: 'x', name: 'Χ', simple: 'χ', asked, strength: 1 }), sheet = list => notes({ course: MODEL.course, notes: [{ area: 'Α', items: [item(list)] }] });
  assert.ok(sheet(['2024-06 1α']).includes('<b>έπεσε</b> Ιούν 2024 · 1α</p>'));
  assert.ok(sheet(many.slice(0, 3)).includes('<b>έπεσε</b> 3 φορές: Ιούν 2026 · 3 4δ, Σεπ 2025 · 2β</p>'));
  const long = sheet(many);
  assert.ok(long.includes('<b>έπεσε</b> 8 φορές, τελευταία: Ιούν 2026 · 3 4δ, Σεπ 2025 · 2β, Ιούν 2025 · 1α</p>'));
  assert.ok(long.includes('<summary>και σε άλλες 4 εξεταστικές</summary>') && long.indexOf('Ιούν 2022') > long.indexOf('<summary>'));
});

test('one or two notes lie across the fold, your words on one side and the exam\'s on the other', () => {
  const html = notes(MODEL, 0);
  assert.ok(html.includes('class="folds few"') && html.includes('class="mine"') && html.includes('class="theirs"'));
  assert.ok(html.indexOf('class="cases"') < html.indexOf('class="theirs"') && html.indexOf('class="theirs"') < html.indexOf('class="exam"'));
  const bare = notes({ course: MODEL.course, notes: [{ area: 'Α', items: [{ id: 'x', name: 'Χ', simple: 'χ', strength: 1 }] }] });
  assert.ok(!bare.includes('class="theirs"'), 'nothing of the exam, no empty half');
  const three = notes({ course: MODEL.course, notes: [{ area: 'Α', items: [1, 2, 3].map(i => ({ id: 'x' + i, name: 'Χ', simple: 'χ', strength: 1 })) }] });
  assert.ok(three.includes('class="folds"'), 'from three on they run down two columns');
});

test('the papers before anything is known', () => {
  assert.ok(notes({ course: MODEL.course, notes: [] }).includes('Λευκή κόλλα'));
  assert.ok(notes(null).includes('Λευκή κόλλα'));
  assert.ok(progress(null).includes('Δεν έχεις μπει ακόμα'));
  const empty = progress({ course: MODEL.course, grade: 0, bar: 0, saved: [], seats: 12, awards: [], exams: [] });
  assert.ok(empty.includes('Όχι ακόμα.') && empty.includes('0 από 12') && empty.includes('Κοιμούνται όλοι ακόμα') && empty.includes('Ξύπνησαν') && !empty.includes('θραν'));
  assert.equal(empty.match(/<li>/g).length, 12, 'twelve empty desks');
});

test('progress: the grade, which exams would be passed, who is back, awards', () => {
  const html = progress(MODEL);
  assert.ok(html.includes('<b>6,4</b>') && html.includes('Περνάς.') && html.includes('58%'));
  assert.ok(html.includes('θα περνούσες 2 από 3'), 'half is a pass');
  assert.ok(html.includes('1 από 12') && html.includes('Ο Πορτιέρης') && html.includes('Περνάς. Σήμερα.'));
  assert.ok(html.includes('1 από 2') && html.includes('21/12/2026') && html.includes('Αντλία'));
  assert.ok(progress({ ...MODEL, grade: 4.9 }).includes('Όχι ακόμα.'));
  assert.ok(!html.includes('<details'), 'three exams need no «και άλλα»');
});

test('progress: the exam he is filling in stands in large numbers, and the honest guess below it', () => {
  const html = progress({ ...MODEL, grade: .1, bar: .12, paper: { name: 'Ιούνιος 2026', points: .15, today: .18 } });
  assert.ok(html.includes('<b>15</b><span>από 100</span>') && html.includes('Ιούνιος 2026') && html.includes('Μονάδες που έχεις ήδη γράψει.'));
  assert.ok(html.includes('Αν το έγραφες σήμερα') && html.includes('<b>18</b>') && html.includes('12%') && html.includes('Εκκρεμεί'));
  assert.ok(progress({ ...MODEL, paper: { name: '<i>', points: 0 } }).includes('κανένα θέμα'));
});

test('progress: who is back comes before the old exams, and of thirty exams only the latest stand open', () => {
  const exams = Array.from({ length: 30 }, (_, i) => ({ id: `${2026 - (i >> 1)}-${i % 2 ? '06' : '09'}`, name: `Εξέταση ${i}`, share: i / 30 })).reverse();
  exams.push({ id: '2021-06-1500', name: 'Ιούνιος 2021, 15:00', share: 0 });
  const html = progress({ ...MODEL, exams }), order = ['class="grade', 'class="seats"', 'class="awards"', 'class="exams"'].map(s => html.indexOf(s));
  assert.ok(order.every(i => i >= 0)); assert.deepEqual(order, [...order].sort((a, b) => a - b));
  const [open, shut] = html.slice(html.indexOf('class="exams"')).split('<details');
  assert.equal(open.match(/<li/g).length, 6); assert.equal(shut.match(/<li/g).length, 25);
  assert.ok(html.includes('<summary>και άλλα 25</summary>') && html.includes('από 31'));
  assert.ok(open.indexOf('Εξέταση 0') < open.indexOf('Εξέταση 1') && open.includes('Εξέταση 5') && !open.includes('Εξέταση 6'), 'the newest first');
  assert.equal(progress({ ...MODEL, exams: exams.slice(0, 8) }).includes('<details'), false, 'two more are not worth a press');
});

test('whatever a save file carries is shown as text', () => {
  const bad = '<img src=x onerror=alert(1)>', html = notes({ course: { code: bad, name: bad }, notes: [{ area: bad, items: [{ id: 'x', name: bad, simple: bad, yes: bad, no: bad, formal: bad, symbols: [[bad, bad]], asked: [bad], strength: 1 }] }] })
    + progress({ course: { code: bad, name: bad }, grade: 1, bar: 1, saved: [{ id: 'x', name: bad, line: bad }], awards: [{ id: 'x', name: bad, text: bad, got: bad }], exams: [{ id: 'x', name: bad, share: 1 }] });
  assert.ok(!html.includes('<img'));
});

/* ---------- The fonts of our own, and what the stylesheets must not lose ---------- */
const sheetOf = name => readFileSync(new URL(`../src/ui/${name}`, import.meta.url), 'utf8').replace(/\/\*[^]*?\*\//g, '');
/** Which signs a TrueType file holds and how wide each is, read from its own tables. */
function readFont(file) {
  const v = new DataView(file.buffer, file.byteOffset, file.byteLength), tables = {};
  for (let i = 0; i < v.getUint16(4); i++) { const at = 12 + i * 16; tables[String.fromCharCode(...file.subarray(at, at + 4))] = { at: v.getUint32(at + 8), size: v.getUint32(at + 12) }; }
  let sum = 0;
  for (let i = 0; i < file.length; i += 4) sum = (sum + v.getUint32(i)) >>> 0;
  const map = tables.cmap.at + 12, segs = v.getUint16(map + 6) / 2, signs = {};
  for (let s = 0; s < segs - 1; s++) {
    const to = v.getUint16(map + 14 + s * 2), from = v.getUint16(map + 16 + segs * 2 + s * 2), delta = v.getUint16(map + 16 + segs * 4 + s * 2);
    for (let c = from; c <= to; c++) { const glyph = (c + delta) & 0xffff, a = v.getUint32(tables.loca.at + glyph * 4), b = v.getUint32(tables.loca.at + glyph * 4 + 4);
      signs[String.fromCodePoint(c)] = { wide: v.getUint16(tables.hmtx.at + glyph * 4), drawn: b > a && v.getInt16(tables.glyf.at + a) > 0 }; }
  }
  return { sum, em: v.getUint16(tables.head.at + 18), up: v.getInt16(tables.hhea.at + 4), down: -v.getInt16(tables.hhea.at + 6), signs };
}
const ranged = css => new Set(css.split(',').flatMap(r => { const [a, b = a] = r.trim().replace(/^U\+/i, '').split('-').map(h => parseInt(h, 16)); return Array.from({ length: b - a + 1 }, (_, i) => String.fromCodePoint(a + i)); }));

test('the signs of the course are a font of our own, the same on every computer, and part of the family Commissioner', async () => {
  const { build, SIGNS } = await import('../src/ui/signs/make.mjs'), made = build();
  for (const [name, file] of Object.entries(made)) assert.deepEqual(new Uint8Array(readFileSync(new URL(`../src/ui/signs/${name}`, import.meta.url))), file, `${name} is not what make.mjs draws: node src/ui/signs/make.mjs`);
  const font = readFont(made['signs.ttf']);
  assert.equal(font.sum, 0xb1b0afba, 'the file adds up as a font must');
  assert.deepEqual([font.em, font.up, font.down], [1000, 1017, 206], 'a line of it is a line of Commissioner, so no sign makes a line taller');
  assert.equal(Object.keys(font.signs).sort().join(''), [...SIGNS].sort().join(''));
  for (const c of '∈∉∅⊆⊂∩∪≠≤≥→←⇒⇔ℕ∀∃◦⊢√') assert.ok(font.signs[c]?.drawn && font.signs[c].wide > 300, `${c} is drawn`);
  /* The stylesheet asks for exactly these signs, for every weight: a face for other weights would not be joined to the letters. */
  const face = sheetOf('style.css').match(/@font-face\{font-family:Commissioner;font-weight:100 900;[^}]*signs\.ttf[^}]*unicode-range:([^};]+)/);
  assert.ok(face, 'style.css has the face');
  assert.deepEqual([...ranged(face[1])].sort(), Object.keys(font.signs).sort());
  /* What Commissioner has itself stays with it. */
  for (const c of '−×·…′=+<>') assert.ok(!font.signs[c], `${c} is Commissioner's own`);
});

test('the 0 of the big letters has nothing inside it, so that q_0 is never q_8', async () => {
  const { build } = await import('../src/ui/signs/make.mjs'), font = readFont(build()['zero.ttf']);
  assert.deepEqual(Object.keys(font.signs).sort(), ['(', ')', '0', 'Δ'], 'a Δ that is not an O, and ( ) that are not [ ]');
  assert.deepEqual([font.em, font.up, font.down, font.signs['0'].wide], [850, 750, 200, 350], 'the measures of Handjet, so that nothing moves');
  const css = sheetOf('style.css');
  assert.match(css, /@font-face\{font-family:Zero;[^}]*zero\.ttf[^}]*unicode-range:U\+0028-0029,U\+0030,U\+0394\}/);
  assert.match(css, /--big:Zero,Handjet,/, 'and it comes before Handjet wherever the big letters are used');
});

test('a panel that has gone takes no press, and neither does anything behind a menu', () => {
  const css = sheetOf('play.css'), ui = readFileSync(new URL('../src/ui/ui.js', import.meta.url), 'utf8');
  assert.match(css, /#ui \.panel:not\(\.on\) \*\{pointer-events:none!important\}/, 'whatever the place itself says about its buttons');
  assert.match(ui, /stand\.inert = !el/); assert.match(ui, /hud\.inert = s !== 'play'/);
});

test('every shade does something on every kind of label: chalk and bare words change the colour of their letters', () => {
  const css = sheetOf('play.css');
  for (const shade of ['hot', 'good', 'bad']) assert.match(css, new RegExp(`\\.label:is\\(\\.slate,\\.bare\\)\\.${shade}\\{--pen:`), shade);
  for (const shade of ['hot', 'good', 'bad']) assert.match(css, new RegExp(`\\.label\\.slate\\.dark\\.${shade}\\{--pen:`), `slate dark ${shade}`);
  assert.match(css, /\.label\.slate>span\{[^}]*color:var\(--pen\)/); assert.match(css, /\.label\.speech\.bare>span\{[^}]*color:var\(--pen\)/);
  assert.match(css, /\.label\.dim>span\{opacity/);
});

test('no layer of the crib sheet is as big as the sheet: each is a small tile, and the desk is a layer that scrolls', () => {
  const css = sheetOf('book.css'), crib = css.match(/\.crib\{[^}]*\}/)[0];
  const layers = crib.match(/background-image:([^;]+);/)[1].split(/,\s*(?=linear-gradient)/), sizes = crib.match(/background-size:([^;}]+)/)[1].split(',');
  assert.equal(sizes.length, layers.length);
  for (const size of sizes) assert.match(size, /^(100% 32px|32px (var\(--fold\)|calc\(2\*var\(--fold\)\))|var\(--sq\) var\(--sq\))$/, `${size}: a gradient as big as the sheet is painted again for every piece of the screen`);
  assert.match(css, /\.desk\{[^}]*background:#[0-9a-f]{6}[^}]*will-change:transform/);
});

test('the cursor of a menu follows the mouse only when the mouse itself has moved', async () => {
  globalThis.addEventListener ??= () => {};
  const { wandered } = await import('../src/ui/options.js');
  assert.equal(wandered({ x: NaN, y: NaN }, 100, 200), false, 'the first that is heard of it says nothing about moving');
  assert.equal(wandered({ x: 100, y: 200 }, 100, 200), false, 'a menu that opens under a mouse lying still');
  assert.equal(wandered({ x: 100, y: 200 }, 101, 200), true);
});
