/* Who is awake is how far the game has got: who sits where in Κ25, at which desk, what the blackboard says, when the lamps come on, where the
   pigeon comes in and goes out, and how somebody who sits is looked at while it speaks. Nobody counts desks, and none is ever missing.
   The room itself needs a browser (tools/checks). Here is what it is told. */
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { AWARDS, BLOCK, COLS, DOING, HEADING, HONOURS, LAID, LAST, MINE, PILLOW, QUESTION, ROOM, ROWS, SAVED, SEATS, boardSays, chair, dreams, lit, present, spot, trying, warmth } from '../src/courses/k25/class/seats.js';
import { END, LECTURE, TEXT, WANTS } from '../src/courses/k25/class/lines.js';
import { plan } from '../src/courses/k25/class/plan.js';
import { TOLLS } from '../src/courses/k25/coast/play.js';
import { TASK } from '../src/courses/k25/coast/lines.js';
import { SOFAR } from '../src/courses/k25/sofar.js';
import { D, DOOR, DROWSY, EXIT, PORTRAIT, PROF, W, entry, heed } from '../src/courses/k25/class/room.js';
import { JUNE } from '../src/courses/k25/class/seats.js';
import { COURSES, OPEN } from '../src/game/places.js';
import { BARRIERS, GRANNY } from '../src/content/talk.js';

const CAST = readFileSync(new URL('../src/people/cast.js', import.meta.url), 'utf8');
const PIGEON = .68, words = t => t.trim().split(/\s+/).length;

test('twelve of them, each at a desk of his own, and a thirteenth desk for the pigeon', () => {
  assert.equal(SEATS.length, 12);
  assert.equal(new Set(SEATS.map(s => s.id)).size, 12);
  const desks = [...SEATS.map(spot), MINE.desk];
  assert.equal(new Set(desks.map(d => `${d.x},${d.z}`)).size, 13, 'nobody shares a desk, and nobody sits at his');
  for (const s of SEATS) {
    assert.ok(s.row >= 0 && s.row < ROWS.length && s.col >= 0 && s.col < COLS.length && Math.abs(s.side) === 1, s.id);
    assert.ok(s.name && s.line && words(s.line) <= 45, `${s.id} has a name and a short line`);
    assert.ok(s.look?.species, `${s.id} is somebody`);
  }
});

test('on every desk lie a few things, and every one of them sleeps on his own in his own way', () => {
  assert.equal(new Set(SEATS.map(s => JSON.stringify(s.nap))).size, 12);
  for (const s of SEATS) {
    assert.ok(Array.isArray(s.has) && s.has.length <= 2 && s.has.every(name => LAID.includes(name)), `${s.id}: ${s.has}`);
    assert.ok(s.nap.on in PILLOW && ['fold', 'reach', 'lap'].includes(s.nap.arms) && Math.abs(s.nap.turn) <= 90, `${s.id} lies on something that is there`);
    assert.ok(!s.nap.with || LAID.includes(s.nap.with), s.id);
    assert.ok(s.has.length + (s.nap.with ? 1 : 0) + (PILLOW[s.nap.on] && s.nap.on !== 'arms' ? 1 : 0) >= 1, `${s.id}: an empty desk is the pigeon's alone`);
  }
});

test('a head that sleeps is down: whoever has a long neck lays it on his desk too, and a shell sits on a stool', async () => {
  /* the crow stands on her beak, with her eyes under her hat. Nobody else holds his head up in his sleep: from the door he would look awake */
  for (const s of SEATS) assert.ok((s.nap.rest ?? .4) < .8 || s.look.species === 'crow', `${s.id}: his head is ${s.nap.rest} heads over his desk`);
  const blank = () => { const c = { width: 1, height: 1 }, g = new Proxy({}, { get: (o, k) => k === 'getImageData' ? (x, y, w, h) => ({ data: new Uint8ClampedArray(w * h * 4) }) : k === 'canvas' ? c : (() => g), set: () => true }); c.getContext = () => g; return c; }, own = globalThis.document;
  globalThis.document = { createElement: blank };
  try {
    const { furniture } = await import('../src/world/desks.js'), F = furniture(), top = piece => Math.max(...piece.wood.pos.filter((v, i) => i % 3 === 1), ...piece.legs.pos.filter((v, i) => i % 3 === 1));
    assert.ok(top(F.chair) > .84 && Math.abs(top(F.stool) - .465) < 1e-9, `a chair ends at ${top(F.chair)}, a stool at ${top(F.stool)}: nothing for a shell to be in`);
    assert.deepEqual(SEATS.filter(s => s.look.species === 'tortoise').map(s => s.id), ['argyris']);
  } finally { globalThis.document = own; }
});

test('each of them is busy with something of its own', () => {
  assert.equal(new Set(SEATS.map(s => s.doing)).size, 12);
  for (const s of SEATS) assert.ok(DOING.includes(s.doing), `${s.id}: ${s.doing}`);
});

test('the desks leave the way to the blackboard free, and a pigeon gets round every one of them', () => {
  const { desk, chair: k } = BLOCK;
  for (const s of [...SEATS, { id: 'the pigeon', mine: true }]) {
    const { x, z } = s.mine ? MINE.desk : spot(s), c = s.mine ? MINE.chair : chair(s);
    assert.ok(Math.abs(x) - desk.x > 1.3, `${s.id} stands in the way from the door to the blackboard`);
    assert.ok(Math.abs(x) + desk.x < W - .22 - PIGEON, `${s.id}: no way past along the wall`);
    assert.ok(z + desk.z0 > -D + 1.5 + PIGEON && c.z + .24 < D - .2, `${s.id} is too near the blackboard or the wall of the door`);
    assert.ok(Math.abs(x) - desk.x > DOOR.w + PIGEON || c.z + .24 < D - 1.5, `${s.id} is in the way of whoever comes in`);
    assert.ok(c.x === x && c.z > z + k.z0 && c.z < z + 1, `${s.id} sits behind the middle of its own desk`);
  }
  for (let i = 1; i < ROWS.length; i++) assert.ok(ROWS[i] + desk.z0 - (ROWS[i - 1] + k.z1) > PIGEON + .02, 'between two rows');
  for (let i = 1; i < COLS.length; i++) { const gap = COLS[i] - COLS[i - 1] - 2 * desk.x; assert.ok(gap < .3 || gap > PIGEON + .2, 'two desks stand together, or well apart'); }
});

test('whoever is named takes its own seat, whoever is not takes the first that is free', () => {
  const ids = l => l.map(s => s.id);
  assert.deepEqual(present().here, [], 'nobody is awake at the beginning');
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

test('a lamp for every three who are awake, the next one tries, and the room only ever gets warmer', () => {
  assert.deepEqual([0, 2, 3, 5, 6, 9, 11, 12].map(lit), [0, 0, 1, 1, 2, 3, 3, 4]);
  assert.equal(trying(0), 0); assert.equal(trying(7), 2); assert.equal(trying(12), -1);
  for (let n = 1; n <= 12; n++) assert.ok(warmth(n) > warmth(n - 1) && lit(n) >= lit(n - 1));
  assert.equal(warmth(0), 0); assert.equal(warmth(12), 1);
});

test('the blackboard counts nothing: the name of the lecture, and once it is given the question stands there for ever', () => {
  const says = boardSays(), before = boardSays(false);
  assert.ok(says[0].text.includes(QUESTION) && says.every(l => words(l.text) <= 14));
  assert.ok(before[0].text.includes(HEADING.code) && before.every(l => words(l.text) <= 14));
  assert.doesNotMatch(before.map(l => l.text).join(' '), /μηχανή/, 'nobody reads what has not been written yet');
});

test('nobody speaks of desks that are missing, counted, carried or shared: in the class, on the board and in the yard', () => {
  const said = [...Object.values(TEXT.goals), TEXT.chair.first, TEXT.chair.title, ...TEXT.hello, ...TEXT.rules, TEXT.back, ...Object.values(END).flatMap(v => typeof v === 'string' ? [v] : Object.values(v)),
    ...SEATS.map(s => s.line), ...[boardSays(), boardSays(false), boardSays(true, true)].flat().map(l => l.text), ...Object.values(WANTS).flatMap(w => [w.want, w.why ?? '']),
    ...Object.values(BARRIERS).flat().map(l => l.text), ...[GRANNY.first, GRANNY.then, GRANNY.turns, ...Object.values(GRANNY.woke), GRANNY.back, GRANNY.end.first, GRANNY.end.turns, GRANNY.end.after].flat().map(l => l.me ?? l)];
  for (const t of said) assert.doesNotMatch(t, /[Ππ]αρόντα|[Λλ]είπ|μοιρά|φέρν\S* το θρανίο|θρανίο του|Δεκαοχτώ|\d+ θραν/, t);
  /* a desk is spoken of only as the place where one sits, and as the old pile in the yard */
  for (const t of said.filter(t => /θραν/i.test(t))) assert.match(t, /θρανίο σου|[Άά]δειο θρανίο|[Ππ]αλιά θρανία/, t);
  for (const w of [...Object.values(WANTS), ...Object.values(GRANNY.wants), ...Object.values(GRANNY.end.wants)]) {
    assert.ok(w.want.split(/[.;!] /).length <= 2 && words(w.want) <= 28, w.want); if (w !== WANTS.lecture) assert.ok(w.why.split(/[.;!] /).length === 1 && words(w.why) <= 14, w.why);
  }
});

test('whoever is awake sits on his chair, and thinks that it was a dream', () => {
  assert.ok(!DOING.includes('on-desk') && SEATS.every(s => s.doing !== 'on-desk'), 'nobody sits on a desk');
  for (const s of SEATS) { assert.match(s.line, /όνειρο|Ονειρεύτηκα/, `${s.name}: ${s.line}`); assert.doesNotMatch(s.line, /Ναιόχι|Παντογνώστ/, 'nobody here knows that it is a real place'); assert.ok(words(s.line) <= 14, s.line); }
});

test('what the goal says fits the moment: no sending back to sleep when nothing more is built', () => {
  for (const t of [TEXT.goals.rest, TEXT.goals.meet, WANTS.wait.want, WANTS.wait.why]) assert.doesNotMatch(t, /[Κκ]οιμήσου|για να συνεχίσεις/, t);
  assert.match(SOFAR.want, /σωθεί/);
  /* under «ΓΙΑΤΙ» stands a reason, and not how far the game is built */
  for (const w of [WANTS.wait, WANTS.rise, TASK.end, TASK.left, GRANNY.wants.awake, SOFAR]) assert.doesNotMatch(w.why ?? '', /έτοιμος|σωθεί|άνοιξε/, w.why);
});

test('the end says plainly that the answer is no, and promises no later lecture', () => {
  assert.match(END.done[0], /δεν υπάρχει/); assert.match(END.done[1], /ΔΕΝ ΓΝΩΡΙΖΩ/);
  for (const t of END.done) assert.doesNotMatch(t, /τελευταίο μάθημα|θα το αποδείξουμε/, t);
});

test('the lecture: whole sentences, one thing on the board for each, and the last of them is the question', () => {
  for (const { text } of LECTURE) assert.ok(words(text) <= 14, text);
  assert.ok(LECTURE.reduce((n, l) => n + words(l.text), 0) <= 45);
  for (let i = 1; i < LECTURE.length; i++) assert.ok(LECTURE[i].draw >= LECTURE[i - 1].draw);
  assert.equal(LECTURE.at(-1).text, QUESTION);
  assert.ok([...LECTURE.map(l => l.text), ...TEXT.hello, ...TEXT.rules, TEXT.back, TEXT.sleepy].every(t => !/όνειρ/i.test(t)), 'he knows of no other country');
});

test('the end: he wakes up in the sentence he fell asleep in, and three lines close the course', () => {
  assert.ok(QUESTION.endsWith(END.asks.slice(1)), 'the very end of the question on the board');
  assert.equal(SEATS.find(s => s.id === LAST).name, 'Δάφνη'); assert.equal(spot(SEATS.find(s => s.id === LAST)).z, MINE.desk.z, 'in his own row');
  for (const t of [END.asks, END.come, ...END.done, END.exam]) assert.ok(words(t) <= 14 && !/όνειρ|Παντογνώστ|Ναιόχι/i.test(t), t);
  assert.ok(END.done.reduce((n, t) => n + words(t), 0) <= 45); for (const t of [END.go, END.door, END.after, ...Object.values(END.lamp), ...Object.values(END.write)]) assert.ok(words(t) <= 14, t);
  assert.match(boardSays(true, true).map(l => l.text).join(' '), /ΔΕΝ ΓΝΩΡΙΖΩ/); assert.doesNotMatch(boardSays(true).map(l => l.text).join(' '), /ΔΕΝ ΓΝΩΡΙΖΩ/);
});

test('your desk is the empty one: beside Δάφνη, with its chair pulled out, a few steps from the door, and you get off it into the way', () => {
  for (const s of SEATS) { const c = chair(s); assert.ok(Math.hypot(c.x - MINE.chair.x, c.z - MINE.chair.z) > 1.2, s.id); }
  const next = SEATS.map(s => ({ s, d: Math.hypot(chair(s).x - MINE.x, chair(s).z - MINE.z) })).sort((a, b) => a.d - b.d)[0];
  assert.equal(next.s.name, 'Δάφνη');
  assert.ok(MINE.chair.z - MINE.desk.z > .5 + .2, 'further from the desk than any other chair: a pigeon is round');
  assert.ok(Math.abs(MINE.z - MINE.chair.z) < .2 && MINE.x === MINE.chair.x, 'he sits on its seat');
  assert.ok(Math.hypot(entry().x - MINE.x, entry().z - MINE.z) < 2.6, 'a few steps from where one comes in');
  assert.ok(Math.abs(DROWSY.from.x - MINE.x) < .7 && DROWSY.from.z < MINE.z + .1, 'the eyes that close are his own');
  /* beside the chair, on the side of the way, clear of the chair, the desk and the next chair in his row */
  const b = MINE.beside, BODY = PIGEON / 2;
  assert.ok(Math.abs(b.x) < Math.abs(MINE.x) && MINE.chair.x - .2 - b.x >= BODY && b.z - BODY > MINE.desk.z + BLOCK.desk.z1, 'he stands beside it, not on it and not in his desk');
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
    for (const s of SEATS) assert.ok(Math.abs(e.x - spot(s).x) > BLOCK.desk.x + BODY || e.z - spot(s).z > BLOCK.chair.z1 + BODY || spot(s).z - e.z > -BLOCK.desk.z0 + BODY, `${name}: it lands on the desk of ${s.id}`);
    assert.ok(inside(cam.x, cam.z), `${name}: the camera has its place behind it`);
    const off = p => { const a = Math.atan2(p.x - cam.x, p.z - cam.z) - e.yaw; return Math.abs(Math.atan2(Math.sin(a), Math.cos(a))); };
    if (!tall) for (const p of [MINE.desk, PROF.left, { x: 0, z: -D }]) assert.ok(off(p) < .8, `${name}: ${off(p).toFixed(2)} aside, out of the picture`);
    else assert.ok(off(PROF.left) < .33 && off({ x: 0, z: -D }) < .43, `an upright phone sees .43 to each side: the professor, who speaks, ${off(PROF.left).toFixed(2)}, and the middle of the board`);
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
  assert.deepEqual(COURSES.k25.saved, OPEN.includes('k25/plain') ? dreams(['k25/plain']) : SAVED); assert.equal(COURSES.k25.awards, HONOURS); assert.notEqual(dreams(['k25/plain']).loop.line, SAVED.loop.line);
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
