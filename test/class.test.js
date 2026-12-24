/* «Η άδεια αίθουσα είναι η πρόοδος»: who sits where in Κ25, what the blackboard says, when the lamps come on, where the pigeon
   comes in and goes out, and how somebody who sits is looked at while it speaks.
   The room itself needs a browser (tools/checks). Here is what it is told. */
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { AWARDS, BLOCK, COLS, DOING, HONOURS, MINE, QUESTION, ROOM, ROWS, SAVED, SEATS, board, boardSays, chair, lit, present, spot, trying, warmth } from '../src/courses/k25/class/seats.js';
import { LECTURE, TEXT } from '../src/courses/k25/class/lines.js';
import { plan } from '../src/courses/k25/class/plan.js';
import { TOLLS } from '../src/courses/k25/coast/play.js';
import { D, DOOR, DROWSY, EXIT, PORTRAIT, PROF, W, entry, heed } from '../src/courses/k25/class/room.js';
import { JUNE } from '../src/courses/k25/class/seats.js';
import { COURSES } from '../src/game/places.js';
import { STEPS } from '../src/world/layout.js';

const CAST = readFileSync(new URL('../src/people/cast.js', import.meta.url), 'utf8');
const PIGEON = .68, words = t => t.trim().split(/\s+/).length;

test('twelve places, one for each step of the pile in the yard, and nobody shares one', () => {
  assert.equal(SEATS.length, 12); assert.equal(SEATS.length, STEPS);
  assert.equal(new Set(SEATS.map(s => s.id)).size, 12);
  assert.equal(new Set(SEATS.map(s => `${s.row},${s.col}`)).size, 12);
  for (const s of SEATS) {
    assert.ok(s.row >= 0 && s.row < ROWS.length && s.col >= 0 && s.col < COLS.length && Math.abs(s.side) === 1, s.id);
    assert.ok(s.name && s.line && words(s.line) <= 45, `${s.id} has a name and a short line`);
    assert.ok(s.look?.species, `${s.id} is somebody`);
  }
});

test('each of them is busy with something of its own', () => {
  assert.equal(new Set(SEATS.map(s => s.doing)).size, 12);
  for (const s of SEATS) assert.ok(DOING.includes(s.doing), `${s.id}: ${s.doing}`);
});

test('the desks leave the way to the blackboard free, and a pigeon gets round every one of them', () => {
  const { desk, chairs } = BLOCK;
  for (const s of SEATS) {
    const { x, z } = spot(s), c = chair(s);
    assert.ok(Math.abs(x) - desk.x > 1.3, `${s.id} stands in the way from the door to the blackboard`);
    assert.ok(Math.abs(x) + desk.x < W - .22 - PIGEON, `${s.id}: no way past along the wall`);
    assert.ok(z + desk.z0 > -D + 1.5 + PIGEON && z + chairs.z1 < D - 1.6, `${s.id} is too near the blackboard or the door`);
    assert.ok(Math.abs(c.x - x) < desk.x && c.z > z + chairs.z0 && c.z < z + chairs.z1, `${s.id} sits at its own desk`);
  }
  for (let i = 1; i < ROWS.length; i++) assert.ok(ROWS[i] + desk.z0 - (ROWS[i - 1] + chairs.z1) > PIGEON + .02, 'between two rows');
  for (let i = 1; i < COLS.length; i++) { const gap = COLS[i] - COLS[i - 1] - 2 * desk.x; assert.ok(gap < .3 || gap > PIGEON + .2, 'two desks stand together, or well apart'); }
});

test('whoever is named takes its own seat, whoever is not takes the first that is free', () => {
  const ids = l => l.map(s => s.id);
  assert.deepEqual(present().here, []);
  assert.deepEqual(ids(present({ saved: ['tape', 'epsilon'] }).here), ['epsilon', 'tape']);
  assert.deepEqual(ids(present({ saved: ['tape', 'epsilon'] }).here), ids(present({ saved: ['epsilon', 'tape'] }).here), 'whoever came first');
  assert.deepEqual(ids(present({ count: 3 }).here), ids(SEATS.slice(0, 3)));
  assert.equal(present({ saved: ['somebody-new', 'tape'], count: 2 }).here.length, 2);
  assert.ok(ids(present({ saved: ['somebody-new', 'tape'] }).here).includes('tape'));
  assert.equal(present({ count: 40 }).here.length, 12);
  assert.equal(present({ saved: ids(SEATS) }).here.length, 12);
  for (let n = 0; n <= 12; n++) assert.equal(present({ saved: ids(SEATS).slice(0, n), count: n }).here.length, n);
});

test('awards go where the list says, and the rest on the shelf, as long as there is room', () => {
  for (const a of AWARDS) assert.ok(['cup', 'frame', 'plant', 'rosette'].includes(a.kind) && a.at in ROOM, a.id);
  assert.equal(new Set(AWARDS.map(a => a.id)).size, AWARDS.length);
  assert.deepEqual(present({ awards: ['june-1a', 'manuals', 'new-one'] }).shown.at(-1), { id: 'new-one', kind: 'cup', at: 'shelf', n: 0 });
  /* There are more of them than the room holds. The first ones stay up, the notebook has them all. */
  const { shown } = present({ awards: AWARDS.map(a => a.id) });
  for (const at in ROOM) assert.equal(shown.filter(a => a.at === at).length, Math.min(ROOM[at], AWARDS.filter(a => a.at === at).length), at);
  for (const at in ROOM) { const here = shown.filter(a => a.at === at); assert.deepEqual(here.map(a => a.n), here.map((_, i) => i), `${at}: one after the other`); }
  const many = present({ awards: Array.from({ length: 30 }, (_, i) => 'x' + i) }).shown;
  assert.equal(many.length, ROOM.shelf, 'no more than fit');
});

test('a lamp for every three desks, the next one tries, and the room only ever gets warmer', () => {
  assert.deepEqual([0, 2, 3, 5, 6, 9, 11, 12].map(lit), [0, 0, 1, 1, 2, 3, 3, 4]);
  assert.equal(trying(0), 0); assert.equal(trying(7), 2); assert.equal(trying(12), -1);
  for (let n = 1; n <= 12; n++) assert.ok(warmth(n) > warmth(n - 1) && lit(n) >= lit(n - 1));
  assert.equal(warmth(0), 0); assert.equal(warmth(12), 1);
});

test('the blackboard counts the desks, and once the lecture is given the question stands under it for ever', () => {
  for (let n = 0; n <= 12; n++) {
    assert.equal(board(n).tally, n);
    const says = boardSays(n), all = says.map(l => l.text).join(' ');
    assert.ok(says[0].text.includes(QUESTION) && says.every(l => words(l.text) <= 14) && all.includes(`θρανία: ${n}.`), all);
    assert.match(all, n === 12 ? /Δεν λείπει κανένα/ : n === 11 ? /Λείπει 1\./ : new RegExp(`Λείπουν ${12 - n}\\.`));
    assert.doesNotMatch(boardSays(n, false).map(l => l.text).join(' '), /μηχανή/, 'nobody reads what has not been written yet');
  }
});

test('the lecture: whole sentences, one thing on the board for each, and the last of them is the question', () => {
  for (const { text } of LECTURE) assert.ok(words(text) <= 14, text);
  assert.ok(LECTURE.reduce((n, l) => n + words(l.text), 0) <= 45);
  for (let i = 1; i < LECTURE.length; i++) assert.ok(LECTURE[i].draw >= LECTURE[i - 1].draw);
  assert.equal(LECTURE.at(-1).text, QUESTION);
  assert.ok([...LECTURE.map(l => l.text), ...TEXT.hello, ...TEXT.rules, TEXT.back, TEXT.sleepy].every(t => !/όνειρ/i.test(t)), 'nobody here knows of the other country');
});

test('your chair is the empty one: beside Δάφνη, where nobody else ever sits, and with room to get to it', () => {
  for (const s of SEATS) { const c = chair(s); assert.ok(Math.hypot(c.x - MINE.x, c.z - MINE.z) > .55, s.id); }
  const next = SEATS.map(s => ({ s, d: Math.hypot(chair(s).x - MINE.x, chair(s).z - MINE.z) })).sort((a, b) => a.d - b.d)[0];
  assert.equal(next.s.name, 'Δάφνη');
  assert.equal(new Set(SEATS.map(s => JSON.stringify(s.nap))).size, 12, 'each sleeps in its own way');
  assert.ok(Math.hypot(entry().x - MINE.x, entry().z - MINE.z) < 2.6, 'a few steps from where one comes in');
  assert.ok(Math.abs(DROWSY.from.x - MINE.x) < .7 && DROWSY.from.z < MINE.z + .1, 'the eyes that close are his own');
  for (const p of Object.values(PROF)) assert.ok(Math.abs(p.x) > 3.7 && Math.abs(p.x) < W - .7, 'beside the board, never before it');
});

test('whoever is met on the coast is the same here: one name, one voice, one kind', () => {
  const met = SEATS.filter(s => s.cast);
  assert.deepEqual(met.map(s => s.cast).sort(), ['argyris', 'fani', 'stathis']);
  for (const s of met) {
    /* cast.js paints, and there is nothing to paint on here: it is read, not run */
    const [, name, voice, species] = CAST.match(new RegExp(`^  ${s.cast}: \\{ name: '([^']+)', voice: ('[^']+'|\\{[^}]*\\}).*\\n +look: \\{ species: '(\\w+)'`, 'm'));
    assert.equal(s.name, name); assert.equal(typeof s.voice === 'string' ? `'${s.voice}'` : s.voice.like, voice[0] === '{' ? voice.match(/like: '(\w+)'/)[1] : voice, s.id); assert.equal(s.look.species, species, s.id);
    assert.equal(SAVED[s.id].name, name, 'and in the notebook');
  }
});

/* ---------- In and out (room.js) ---------- */
const BODY = PIGEON / 2, out = (x, z) => Math.hypot(x - EXIT.x, z - EXIT.z) < EXIT.r;

test('whoever steps into the doorway is out, wherever in its width he crosses, and nobody who walks along the wall inside', () => {
  const side = DOOR.w - BODY, back = D + DOOR.deep - BODY;
  /* everywhere the middle of a pigeon can be once it is past the wall, corners included */
  for (let x = -side; x <= side + 1e-9; x += side / 10) for (let z = D + .12; z <= back + 1e-9; z += .02) assert.ok(out(x, z), `stuck in the doorway at ${x.toFixed(2)}, ${z.toFixed(2)}`);
  assert.ok(out(-side, back) && out(side, back), 'the two corners at the back, where S after coming in used to end');
  /* inside, the wall keeps its middle half a body away from the doorway */
  for (let x = -W; x <= W; x += .05) for (let z = -D; z <= D - BODY + 1e-9; z += .02) assert.ok(!out(x, z), `thrown out from inside at ${x.toFixed(2)}, ${z.toFixed(2)}`);
});

const inside = (x, z) => Math.abs(x) < W - .2 && z > -D + .2 && z < D - .2;
test('the pigeon comes in well inside, and sees the board, the professor and the empty chair in one picture', () => {
  for (const tall of [false, true]) {
    const e = entry(tall), name = tall ? 'tall' : 'wide', sin = Math.sin(e.yaw), cos = Math.cos(e.yaw), cam = { x: e.x - sin * 1.6, z: e.z - cos * 1.6 };
    assert.ok(inside(e.x, e.z) && !out(e.x, e.z), name);
    for (const s of SEATS) assert.ok(Math.abs(e.x - spot(s).x) > BLOCK.desk.x + BODY || e.z - spot(s).z > BLOCK.chairs.z1 + BODY || spot(s).z - e.z > -BLOCK.desk.z0 + BODY, `${name}: it lands on the desk of ${s.id}`);
    assert.ok(inside(cam.x, cam.z), `${name}: the camera has its place behind it`);
    const off = p => { const a = Math.atan2(p.x - cam.x, p.z - cam.z) - e.yaw; return Math.abs(Math.atan2(Math.sin(a), Math.cos(a))); };
    if (!tall) for (const p of [MINE, PROF.left, { x: 0, z: -D }]) assert.ok(off(p) < .8, `${name}: ${off(p).toFixed(2)} aside, out of the picture`);
  }
  assert.ok(entry(true).pitch > entry(false).pitch, 'an upright phone looks further down, at the floor and not at the ceiling');
});

test('whoever sits turns to the one who speaks to it, and the camera goes round to its face', () => {
  const NECK = 1.5;
  for (const [dx, dz, name] of [[.3, 1, 'behind'], [1, 0, 'beside'], [1, -1, 'ahead and aside'], [.2, -1.1, 'ahead'], [.6, -.9, 'ahead, at the corner of the desk'], [-.4, 1.2, 'behind, west'], [-1, .1, 'beside, west'], [-.6, -1, 'ahead, west']]) {
    const h = heed(dx, dz), east = dx > 0 ? 1 : -1, round = Math.abs(Math.atan2(dx, -dz));
    assert.equal(h.side, east, name);
    assert.equal(Math.sign(h.look[0]), -east, `${name}: its left is the west, so to somebody in the east it turns to its right`);
    assert.ok(Math.abs(h.look[0]) <= NECK + 1e-9 && h.look[1] > 0 && h.look[1] < .5, `${name}: no further than a neck goes, and up a little`);
    /* the camera looks south at it (cos > 0) from the side of the speaker, and the face is turned to it: person() turns a head by .78 of the look */
    assert.ok(Math.cos(h.yaw) > .45 && Math.sign(-Math.sin(h.yaw)) === east, `${name}: the camera is in front of it, on the side of the speaker`);
    assert.ok(Math.abs(Math.abs(h.yaw) - Math.abs(h.look[0]) * .78) < .5, `${name}: it sees the face, not an ear`);
    if (round > .5 && round < .8) assert.ok(Math.abs(Math.abs(h.yaw) - round) < 1e-9, `${name}: from where the speaker stands`);
    /* a tower of books stands .54 before a chair and is .15 wide: the line to the face passes beside it */
    assert.ok(.54 * Math.tan(Math.abs(h.yaw)) > .15 + .1, `${name}: not through what stands on the desk`);
    /* where the camera stands at the most, from the chair: before the desk, short of the row in front (its chairs are a row further, 1.7, and a head is .25) */
    const ahead = Math.cos(h.yaw) * h.reach, aside = Math.abs(Math.sin(h.yaw)) * h.reach;
    assert.ok(ahead > .9 && ahead < ROWS[1] - ROWS[0] - .25 - .25, `${name}: ${ahead.toFixed(2)} m ahead`);
    /* and whoever sits beside, at the next desk (the nearest is .775 away), is at least half a metre from the line to it */
    for (const near of [COLS[1] - COLS[0] - .6, COLS[1] - COLS[0], COLS[1] - COLS[0] + .6]) if (aside > near) assert.ok(near / Math.tan(Math.abs(h.yaw)) > .5, `${name}: over the head of a neighbour ${near.toFixed(2)} away`);
  }
  assert.ok(Math.abs(heed(.3, 1).look[0]) > 1.2, 'to somebody behind it turns as far as it can');
  assert.ok(Math.abs(heed(.3, -1.2).look[0]) < .3, 'to somebody in front it hardly turns');
  /* straight behind, a step to the left or the right must not throw the head from one shoulder to the other */
  assert.equal(heed(.05, 1, 1).side, 1); assert.equal(heed(-.05, 1, 1).side, 1); assert.equal(heed(.05, 1, -1).side, -1);
  assert.equal(heed(-.3, 1, 1).side, -1, 'but a real step to the other side does');
  assert.ok(PORTRAIT.tall > 1 && PORTRAIT.tall < 2 && PORTRAIT.leave > .3 && PORTRAIT.leave < 1, 'near enough for a face, and it lets go of whoever walks off');
});

test('who can be saved and what can be earned is written once, here', () => {
  assert.equal(COURSES.k25.saved, SAVED); assert.equal(COURSES.k25.awards, HONOURS);
  assert.deepEqual(Object.keys(SAVED), SEATS.map(s => s.id)); assert.deepEqual(Object.keys(HONOURS), AWARDS.map(a => a.id));
  assert.equal(COURSES.k25.seats, SEATS.length);
});

/* ---------- The sheet of June, answered (docs/places/coast.md, 6.11) ---------- */
test('what is chalked on the board is the machine of the tolls, whole', () => {
  const p = plan();
  assert.deepEqual(p.all.map(e => [e.from, e.letter, e.to].join()).sort(), TOLLS.moves.map(String).sort());
  assert.deepEqual(p.nodes.filter(n => n.start).map(n => n.id), [TOLLS.start]); assert.deepEqual(p.nodes.filter(n => n.final).map(n => n.id).sort(), [...TOLLS.finals].sort());
  assert.deepEqual(p.nodes.map(n => n.q), ['q0', 'q1', 'q2']);
  assert.equal(p.edges.length, 5, 'the two that lead from a circle back to itself are drawn as one');
  for (const e of p.edges) if (e.from !== e.to) assert.equal(Math.abs(e.x0 - e.x1), 120, 'no arrow passes over a third circle');
  assert.equal(JUNE.reduce((n, [, points]) => n + points, 0), 100); assert.equal(JUNE[0][1], 15);
});
