/* «Η άδεια αίθουσα είναι η πρόοδος»: who sits where in Κ25, what the blackboard says, when the lamps come on, where the pigeon
   comes in and goes out, and how somebody who sits is looked at while it speaks.
   The room itself needs a browser (tools/checks). Here is what it is told. */
import test from 'node:test';
import assert from 'node:assert/strict';
import { AWARDS, BLOCK, COLS, DOING, HONOURS, ROOM, ROWS, SAVED, SEATS, board, boardSays, chair, lit, present, spot, trying, warmth } from '../src/courses/k25/class/seats.js';
import { DOORS } from '../src/courses/k25/doors/data.js';
import { PEOPLE } from '../src/courses/k25/doors/lines.js';
import * as SKILLS from '../src/courses/k25/skills/index.js';
import { createLearn } from '../src/game/learn.js';
import { SHEET, TEXT } from '../src/courses/k25/class/lines.js';
import { asks, plan, shown } from '../src/courses/k25/class/plan.js';
import { D, DOOR, EXIT, H, PORTRAIT, SIGHT, W, entry, heed } from '../src/courses/k25/class/room.js';
import { JUNE } from '../src/courses/k25/class/seats.js';
import { COURSES } from '../src/game/places.js';
import { accepts, problems } from '../src/theory/automata.js';
import { STEPS } from '../src/world/layout.js';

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
  const { shown } = present({ awards: [...AWARDS.map(a => a.id), 'new-one'] });
  assert.equal(shown.length, AWARDS.length + 1);
  assert.deepEqual(shown.at(-1), { id: 'new-one', kind: 'cup', at: 'shelf', n: AWARDS.filter(a => a.at === 'shelf').length });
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

test('the blackboard counts the desks, and changes what it says when the last one is back', () => {
  for (let n = 0; n <= 12; n++) {
    const b = board(n), says = boardSays(n);
    assert.equal(b.tally, n);
    assert.equal(b.struck, n > 0 && n < 12);
    assert.ok(says.length >= 2 && says.every(l => l.text && words(l.text) <= 45));
    assert.ok(says.some(l => l.text.includes(String(n))), `at ${n} it says how many`);
  }
  assert.notEqual(board(12).big[0], board(11).big[0]);
  assert.equal(board(0).big.join(' '), 'Το μάθημα αρχίζει μόλις γυρίσουν τα θρανία.');
});

test('the pigeon reads the big line whole, both halves of it, whatever the count', () => {
  for (let n = 0; n <= 12; n++) assert.ok(boardSays(n)[0].text.startsWith(board(n).big.join(' ')), `at ${n}: ${boardSays(n)[0].text}`);
  assert.equal(boardSays(0)[0].text, 'Το μάθημα αρχίζει μόλις γυρίσουν τα θρανία.');
  assert.equal(boardSays(12)[0].text, 'Το μάθημα αρχίζει. Από κάτω: «Όποιος ήρθε τώρα, έχει χάσει μόνο την εισαγωγή.»', 'the last sentence of the course');
});

test('one desk came back and one is missing: the board counts in the singular too', () => {
  const all = n => boardSays(n).map(l => l.text).join(' ');
  assert.match(all(1), /Γύρισε 1,/); assert.match(all(1), /Λείπουν 11\./);
  assert.match(all(2), /Γύρισαν 2,/); assert.match(all(11), /Γύρισαν 11,/); assert.match(all(11), /Λείπει 1\./);
  for (let n = 0; n <= 12; n++) assert.doesNotMatch(all(n), /Γύρισαν 1,|Λείπουν 1\.|Γύρισε [02-9]|Λείπει (?!1\.)/, `at ${n}: ${all(n)}`);
});

test('Argyris has one name, on the talk box, on the prompt and in the notebook', () => {
  assert.equal(SEATS.find(s => s.id === 'argyris').name, PEOPLE.argyris.name);
  assert.equal(SAVED.argyris.name, PEOPLE.argyris.name);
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

test('the pigeon comes in well inside, on the way between the desks, and S takes it straight back out', () => {
  for (const tall of [false, true]) for (const shut of [false, true]) {
    const e = entry(shut, tall), name = `${tall ? 'tall' : 'wide'}, ${shut ? 'shut' : 'open'}`;
    assert.ok(!out(e.x, e.z) && D - e.z >= 3 && D - e.z <= 4, `${name}: three or four metres in, so the camera has room and the way out is not far`);
    for (const s of SEATS) assert.ok(Math.abs(e.x - spot(s).x) > BLOCK.desk.x + BODY || e.z - spot(s).z > BLOCK.chairs.z1 + BODY || spot(s).z - e.z > -BLOCK.desk.z0 + BODY, `${name}: it lands on the desk of ${s.id}`);
    assert.ok(Math.abs(Math.PI - e.yaw) <= .8 && (e.yaw < Math.PI) === shut, `${name}: it looks at the blackboard, and to the east of it while that door is shut`);
    assert.ok(e.pitch > 0 && e.pitch < .6 && entry(shut, true).pitch > entry(shut, false).pitch, 'an upright phone looks further down, at desks and not at the ceiling');
    if (tall) continue;
    /* the line it looks along, backwards: through the middle of the doorway, and clear of its sides by more than the camera keeps (.2) as far as its back */
    const sin = Math.sin(e.yaw), cos = Math.cos(e.yaw), back = z => e.x - sin * (z - e.z) / -cos;
    assert.ok(Math.abs(back(D)) < .05, `${name}: the camera behind it looks in through the middle of the doorway`);
    assert.ok(Math.abs(back(D + DOOR.deep - .2)) < DOOR.w - .2 - .1, `${name}: and has the whole doorway to stand in`);
    /* S is the same line: wherever it crosses the wall, a pigeon fits through there */
    assert.ok(Math.abs(back(D - BODY)) < DOOR.w - BODY, `${name}: S leads out of the door`);
  }
});

test('an upright phone reads the board first, from inside the room, and does not step back through the wall', () => {
  const f = SIGHT;
  assert.ok(Math.abs(f.from.x) < W - .2 && Math.abs(f.from.z) < D - .2 && f.from.y > 1.7 && f.from.y < H - .2, 'over the head of a pigeon, under the ceiling');
  assert.ok(f.at.z < f.from.z && f.at.y < f.from.y, 'it looks into the room, and down');
  /* still() of src/engine/shot.js goes back by across / 2 * wide / SIDE / own times, never less than once: an upright phone has wide 2 */
  const own = Math.hypot(f.at.x - f.from.x, f.at.y - f.from.y, f.at.z - f.from.z), SIDE = Math.tan(55 * Math.PI / 360) * 16 / 9;
  assert.ok(f.across / 2 * 2 / SIDE / own <= 1, 'it stays where it was put');
  /* it sees 45° up and down: the pigeon is whole in the picture, and so is the board */
  const e = entry(true, true), flat = Math.hypot(f.at.x - f.from.x, f.at.z - f.from.z), pitch = Math.atan2(f.from.y - f.at.y, flat), up = (y, far) => Math.atan2(y - f.from.y, far) + pitch;
  const far = Math.hypot(e.x - f.from.x, e.z - f.from.z);
  assert.ok(far > 3 && up(0, far) > -.7 && up(1.7, far) < .7, 'the pigeon from its feet to its head, not too near');
  assert.ok(up(2.4, D + f.from.z) < .7 && up(H, D + f.from.z) > .45, 'the board, and not much ceiling over it');
  assert.ok(f.hold > .8 && f.hold + f.turn <= 3.5, 'time to read the count, and not long before it rests on the door');
  /* whoever pulls the stick back while it lasts goes where the picture comes from: out of the door */
  const back = e.x - Math.sin(f.yaw) * (D - BODY - e.z) / -Math.cos(f.yaw);
  assert.ok(Math.cos(f.yaw) < -.9 && Math.abs(back) < DOOR.w - BODY, 'it looks at the board, and S leads out of the door');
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

/* ---------- The sheet of June (docs/places/opening.md, 8) ---------- */
test('what is drawn on the sheet is the newcomer himself, whichever way the player built him', () => {
  const p = plan(), door = DOORS.neos, id = q => p.nodes.find(n => n.id === q);
  const m = { alphabet: ['a', 'b'], states: p.nodes.map(n => n.id), start: asks(p).start, finals: asks(p).finals, moves: p.all.map(e => [e.from, e.letter, e.to]) };
  assert.deepEqual(problems(m), []);
  for (let n = 0, words = ['']; n < 9; n++, words = words.flatMap(w => [w + 'a', w + 'b'])) for (const w of words) assert.equal(accepts(m, w), door.rule.test(w), w || 'ε');
  assert.equal(p.all.length, 6, 'three circles, two letters, six arrows');
  assert.equal(p.edges.length, 5, 'the two of the stone are drawn as one in the end');
  assert.equal(id(m.start).q, 'q0');
  assert.deepEqual(asks(p).letters.map(e => [e.from, e.letter]), [['quiet', 'a'], ['ready', 'b']]);
  for (const e of p.edges) if (e.from !== e.to) assert.equal(Math.abs(e.x0 - e.x1), 120, 'no arrow passes over a third circle');
});

test('the sheet says what the door says, letter for letter, and its boxes are the whole exam', () => {
  const line = SHEET.formula.map(([, t]) => t).join('');
  assert.equal(line, `L = ${DOORS.neos.rule.formal}.`);
  for (const [piece] of SHEET.formula) if (piece && piece !== 'rule') assert.ok(SHEET.notes[piece], `a note for ${piece}`);
  assert.equal(JUNE.reduce((n, [, points]) => n + points, 0), 100);
  assert.ok(JUNE[0][1] === 15 && SHEET.head.includes('15'));
  const lines = Object.values(TEXT).flat(); for (const l of lines) assert.ok(words(l) <= 45, l);
  assert.ok(words([TEXT.exam, SHEET.asks.join('')].join(' ')) <= 45 && words(TEXT.shape.join(' ')) <= 45 && words([...SHEET.answer, ...TEXT.points].join(' ')) <= 45, 'no more than 45 words between two presses');
});

test('what goes in its place at the first try on the sheet has been shown twice, and then it is known', () => {
  const head = DOORS.neos.skills, all = { start: true, keys: true, letters: true };
  assert.deepEqual(shown(all), ['dfa-run', 'empty-word', 'dfa-state-meaning']);
  assert.deepEqual(shown(all, true), ['dfa-run', 'empty-word'], 'whoever was shown the states down there is not told he found them');
  assert.deepEqual(shown({ start: false, keys: true, letters: true }), ['empty-word', 'dfa-state-meaning'], 'the arrow that slid to its place shows nothing');
  assert.deepEqual(shown({ start: true, keys: true, letters: false }), ['empty-word', 'dfa-state-meaning']);
  assert.deepEqual(shown({ start: true, keys: false, letters: true }), ['dfa-run']);
  assert.deepEqual(shown({ start: false, keys: false, letters: false }), []);
  for (const id of shown(all)) { assert.ok(SKILLS.skill(id), id); assert.ok(head.won.includes(id), `${id} was done in the head first`); }
  /* The skills of the question itself are not given away: he found the arrows and the keys, not the states. */
  const june = Object.values(COURSES.k25.written ?? {}).flatMap(w => w.needs), none = shown(all).filter(id => june.includes(id));
  assert.deepEqual(none, []);
  /* After the head and a clean sheet he knows what he has done twice, and nothing that he has not done. */
  const learn = createLearn({ skills: SKILLS, store: {}, now: () => 0 });
  learn.won(head.won, { hard: head.hard });
  assert.deepEqual([...learn.known().values()].filter(v => v >= .6), [], 'once is not yet knowing');
  learn.won(shown(all), { hard: 1 });
  assert.deepEqual([...learn.known()].filter(([, v]) => v >= .6).map(([id]) => id).sort(), ['dfa-run', 'dfa-state-meaning', 'empty-word']);
  assert.equal(learn.grade(), 0, 'and the grade is what it was: nobody passes an exam after ten minutes');
});
