/* The drawing of an automaton as the slides draw it (src/ui/drawing.js): where its lines, its letters and its signs stand.
   Only the measures: no picture is made here, and the file is read without a page. The automata are small ones of this file. */
import assert from 'node:assert/strict';
import test from 'node:test';
import { along, arch, ends, layout, merge, rim, wide } from '../src/ui/drawing.js';

const R = 1.7, TURN = 13, PAD = 1.2, AB = ['a', 'b'], DEG = 180 / Math.PI;
/* Three circles in a triangle with the first at the bottom, each with its loop on its outer side, and any arrow may come: little room.
   The notes are tried on every circle, the long one too. */
const triangle = names => [{ id: 'calm', name: 'q_0', note: names[0], x: 0, y: 1.8, loop: 129 }, { id: 'sulky', name: 'q_1', note: names[1], x: 4.4, y: -4, loop: 55 }, { id: 'hurt', name: 'q_2', note: names[2], x: -4.4, y: -4, loop: 305 }];
const shuffles = l => l.length < 2 ? [l] : l.flatMap((x, i) => shuffles([...l.slice(0, i), ...l.slice(i + 1)]).map(rest => [x, ...rest]));
const TRIANGLES = [['Ήρεμη', 'Μουτρωμένη', 'Προσβεβλημένη'], ['Ήσυχος', 'Έτοιμος', 'Προσβεβλημένος']].flatMap(shuffles).map(triangle), FIRST = TRIANGLES[0];
/* Three in a row, as a sheet of paper has them. */
const row = [{ id: 'p', name: 'q_0', x: 0, y: 0 }, { id: 'q', name: 'q_1', x: 6, y: 0 }, { id: 'r', name: 'q_2', x: 12, y: 0 }];

const length = pts => pts.slice(1).reduce((n, p, i) => n + Math.hypot(p[0] - pts[i][0], p[1] - pts[i][1]), 0);
const dots = (pts, gap = .03) => { const l = length(pts), n = Math.ceil(l / gap); return Array.from({ length: n + 1 }, (_, i) => along(pts, l * i / n)); };
/** How far a point is from a box, 0 inside it. */
const off = (b, x, y) => Math.hypot(Math.max(Math.abs(b.x - x) - b.w / 2, 0), Math.max(Math.abs(b.y - y) - b.h / 2, 0));
const between = (a, b) => Math.max(Math.abs(a.x - b.x) - (a.w + b.w) / 2, Math.abs(a.y - b.y) - (a.h + b.h) / 2);
const pairs = states => states.flatMap(a => states.map(b => [a.id, b.id]));
const who = states => states.map(s => s.note).join(' ');

test('an arrow leaves to the right of the straight line and arrives to the left of it, so the two directions are two lanes', () => {
  const a = { x: 0, y: 0 }, b = { x: 10, y: 0 }, there = ends(a, b, R, TURN), back = ends(b, a, R, TURN), lane = Math.sin(TURN / DEG) * R;
  assert.equal(there.out, 103); assert.equal(there.in, 257);
  /* y grows downwards: whoever goes east has the south on his right */
  assert.ok(Math.abs(there.y0 - lane) < 1e-9 && Math.abs(there.y1 - lane) < 1e-9, 'eastwards it runs below the line, and parallel to it');
  assert.ok(Math.abs(back.y0 + lane) < 1e-9 && Math.abs(back.y1 + lane) < 1e-9, 'westwards above it');
  assert.ok(Math.abs(Math.hypot(there.x0, there.y0) - R) < 1e-9 && Math.abs(Math.hypot(there.x1 - b.x, there.y1) - R) < 1e-9, 'from circle to circle');
  const up = ends(a, { x: 0, y: -10 }, R, TURN);
  assert.ok(up.x0 > 0 && Math.abs(up.x0 - up.x1) < 1e-9, 'northwards it keeps to the east');
  const L = layout({ states: FIRST, alphabet: AB, r: R, turn: TURN });
  for (const [from, to] of pairs(L.states)) if (from !== to) {
    const way = L.route(from, to), e = ends(L.state(from), L.state(to), R, TURN);
    assert.deepEqual(way.pts, [[e.x0, e.y0], [e.x1, e.y1]], `${from} to ${to}: straight, where nobody is in the way`);
    assert.ok(way.bow === 0 && !way.loop && Math.abs(way.out - e.out) < 1e-9 && Math.abs(way.in - e.in) < 1e-9);
  }
});

test('a loop stands on its circle with both feet, 66 degrees apart, and its top is a little over one radius away', () => {
  const c = { x: 2, y: -1 }, pts = arch(c, 129, R), far = p => Math.hypot(p[0] - c.x, p[1] - c.y), at = p => (Math.atan2(p[0] - c.x, c.y - p[1]) * DEG + 360) % 360, top = pts[pts.length >> 1];
  assert.ok(Math.abs(far(pts[0]) - R) < 1e-6 && Math.abs(far(pts.at(-1)) - R) < 1e-6, 'both feet on the circle');
  assert.ok(Math.abs(at(pts[0]) - 96) < 1e-6 && Math.abs(at(pts.at(-1)) - 162) < 1e-6, 'it goes clockwise, from 33° before its middle to 33° after it');
  assert.ok(Math.abs(at(top) - 129) < 1e-6 && Math.abs(far(top) - R * 2.147) < 1e-9, 'the top is over the middle');
  for (const p of pts.slice(1, -1)) assert.ok(far(p) > R && far(p) <= R * 2.147 + 1e-9);
  const L = layout({ states: FIRST, alphabet: AB, r: R });
  for (const s of L.states) { const way = L.route(s.id, s.id); assert.ok(way.loop); assert.deepEqual(way.pts, arch(s, s.loop, R)); assert.ok(Math.abs(way.length - length(way.pts)) < 1e-9); }
  assert.deepEqual(layout({ states: row }).route('p', 'p').pts, arch(row[0], 0, 1.7), 'not told where: above');
});

test('moves with the same ends are one arrow, and its letters stand in the order of the alphabet', () => {
  const m = merge([['p', 'b', 'q'], ['q', 'b', 'q'], ['p', 'a', 'q'], ['q', 'a', 'p'], ['p', 'a', 'q']], AB);
  assert.deepEqual(m, [{ key: 'p>q', from: 'p', to: 'q', letters: ['a', 'b'] }, { key: 'q>q', from: 'q', to: 'q', letters: ['b'] }, { key: 'q>p', from: 'q', to: 'p', letters: ['a'] }]);
  assert.deepEqual(merge([['p', 'c', 'p'], ['p', 'b', 'p'], ['p', 'a', 'p']], ['c', 'a']).map(a => a.letters), [['c', 'a', 'b']], 'a letter the alphabet does not know comes last');
  assert.deepEqual(merge([], AB), []);
});

test('with all nine arrows drawn, no letters stand on a circle, on a line or on other letters', () => {
  const L = layout({ states: FIRST, alphabet: AB, r: R, turn: TURN, pad: PAD }), all = pairs(L.states);
  assert.equal(all.length, 9);
  for (const letters of [['a'], ['b'], AB]) {
    const boxes = all.map(([from, to]) => ({ from, to, ...L.label(from, to, letters) }));
    for (const b of boxes) {
      for (const s of L.states) assert.ok(off(b, s.x, s.y) > R + .08, `the ${letters} of ${b.from} to ${b.to} stand on the circle of ${s.id}`);
      for (const o of boxes) if (o !== b) assert.ok(between(b, o) > .12, `${b.from} to ${b.to} and ${o.from} to ${o.to} share their place, ${between(b, o)}`);
      for (const [from, to] of all) {
        const far = Math.min(...dots(L.route(from, to).pts).map(p => off(b, p.x, p.y)));
        assert.ok(far > .08, `the ${letters} of ${b.from} to ${b.to} lie on the line from ${from} to ${to}, ${far}`);
        if (from === b.from && to === b.to) assert.ok(far < R * .5, 'and they are beside their own');
      }
    }
  }
});

test('the letters of a loop are inside it, and do not move when a second letter comes', () => {
  const L = layout({ states: FIRST, alphabet: AB });
  for (const s of L.states) {
    const one = L.label(s.id, s.id, ['b']), two = L.label(s.id, s.id, AB), far = Math.hypot(two.x - s.x, two.y - s.y);
    assert.ok(Math.abs(one.x - two.x) < 1e-9 && Math.abs(one.y - two.y) < 1e-9);
    assert.ok(far > R + two.h / 2 && far < R * 2.147 - two.h / 2, `${s.id}: ${far}`);
    assert.ok(two.w > one.w && one.w === one.h);
  }
});

test('a note is beside its circle and on nothing: no arrow, no letters, no other note, whoever has which name', () => {
  for (const states of TRIANGLES) {
    const L = layout({ states, alphabet: AB }), all = pairs(L.states), labels = all.map(([from, to]) => L.label(from, to));
    for (const s of L.states) {
      const t = s.tag, it = `${who(states)}: ${s.note}`;
      assert.ok(t.w > wide(s.note, .34 * R) && t.h > .34 * R, 'the words fit in their box');
      const gap = off(t, s.x, s.y) - R;
      assert.ok(gap > .2 && gap < .6 && Math.abs(t.x - s.x) < t.w * .65, `${it} is ${gap} from its circle`);
      for (const o of L.states) if (o !== s) { assert.ok(off(t, o.x, o.y) > R + .1, `${it} on the circle of ${o.id}`); assert.ok(between(t, o.tag) > .15, `${it} on the note of ${o.id}`); }
      for (const b of labels) assert.ok(between(t, b) > .15, `${it} on letters`);
      for (const [from, to] of all) assert.ok(Math.min(...dots(L.route(from, to).pts).map(p => off(t, p.x, p.y))) > .2, `${it} on the line from ${from} to ${to}`);
    }
  }
  assert.equal(layout({ states: row }).states[0].tag, null, 'no note, no place for one');
});

test('the sign of the start is on the left where there is room, and on nothing', () => {
  for (const states of TRIANGLES) {
    const L = layout({ states, alphabet: AB }), first = L.state('calm'), all = pairs(L.states);
    assert.equal(first.mark.deg, 270, `${who(states)}: the one at the bottom has its left free`);
    const [up, tip, down] = first.mark.pts;
    assert.ok(Math.abs(Math.hypot(tip[0] - first.x, tip[1] - first.y) - R) < .05, 'its point is on the circle');
    assert.ok(up[0] < tip[0] && down[0] < tip[0] && up[1] < tip[1] && down[1] > tip[1], 'and it opens away from it, like >');
    for (const p of dots(first.mark.pts)) {
      for (const s of L.states) { assert.ok(Math.hypot(p.x - s.x, p.y - s.y) > R - .01); assert.ok(off(s.tag, p.x, p.y) > .15, `${who(states)}: the sign is on the note of ${s.id}`); }
      for (const [from, to] of all) { assert.ok(off(L.label(from, to), p.x, p.y) > .15); assert.ok(Math.min(...dots(L.route(from, to).pts, .1).map(q => Math.hypot(q.x - p.x, q.y - p.y))) > .3, `the sign is on the line from ${from} to ${to}`); }
    }
  }
  /* in a row only the first has its left free: the others put the sign where no arrow passes, the bent ones included */
  const L = layout({ states: row, r: 1 });
  assert.equal(L.states[0].mark.deg, 270);
  for (const s of L.states) for (const p of dots(s.mark.pts)) for (const [from, to] of pairs(L.states)) assert.ok(Math.min(...dots(L.route(from, to).pts, .05).map(q => Math.hypot(q.x - p.x, q.y - p.y))) > .15, `${s.id}: its sign is on the line from ${from} to ${to}`);
});

test('the piece that is asked for leads nowhere: to no circle, through no line, over no words', () => {
  for (const states of [TRIANGLES[0], TRIANGLES[3], TRIANGLES[6], TRIANGLES[11]]) {
    const L = layout({ states, alphabet: AB }), all = pairs(L.states);
    for (const s of L.states) for (const l of AB) {
      const t = L.stub(s.id, l), it = `${who(states)}: ${l} from ${s.id} at ${t.deg}°`, end = t.pts[1];
      assert.ok(Math.abs(Math.hypot(t.pts[0][0] - s.x, t.pts[0][1] - s.y) - R) < 1e-9 && Math.abs(t.length - Math.hypot(end[0] - t.pts[0][0], end[1] - t.pts[0][1])) < 1e-9, `${it} begins on its circle`);
      assert.ok(t.length > R * .6 && t.length < R * 1.3, 'and is short');
      const body = [...dots(t.pts, .05).slice(8).map(p => ({ ...p, r: .2 })), t.ask];
      for (const p of body) {
        for (const o of L.states) if (o !== s) assert.ok(Math.hypot(p.x - o.x, p.y - o.y) > R + p.r + .1, `${it} points at ${o.id}`);
        for (const o of L.states) assert.ok(off(o.tag, p.x, p.y) > p.r, `${it} goes over the note of ${o.id}`);
        for (const [from, to] of all) {
          assert.ok(off(L.label(from, to), p.x, p.y) > p.r, `${it} goes over the letters of ${from} to ${to}`);
          assert.ok(Math.min(...dots(L.route(from, to).pts, .1).map(q => Math.hypot(q.x - p.x, q.y - p.y))) > p.r, `${it} goes through the line from ${from} to ${to}`);
        }
      }
      for (const [from, to] of all) assert.ok(between(t.label, L.label(from, to)) > .05, `${it}: its letter is on other letters`);
      for (const o of L.states) { assert.ok(off(t.label, o.x, o.y) > R + .03, `${it}: its letter is on a circle`); assert.ok(between(t.label, o.tag) > .05, `${it}: its letter is on a note`); }
    }
  }
  const told = layout({ states: FIRST.map(s => ({ ...s, stubs: { b: 74 } })), alphabet: AB });
  assert.equal(told.stub('calm', 'b').deg, 74, 'whoever knows where it leaves says so');
  assert.notEqual(told.stub('calm', 'a').deg, 74);
});

test('the sheet holds everything there may ever be, with room round it, and is the same sheet every time', () => {
  for (const states of TRIANGLES) {
    const L = layout({ states, alphabet: AB, pad: PAD }), b = L.box, all = pairs(L.states);
    const inside = (x, y, m, what) => assert.ok(x - m >= b.x + PAD - 1e-9 && x + m <= b.x + b.w - PAD + 1e-9 && y - m >= b.y + PAD - 1e-9 && y + m <= b.y + b.h - PAD + 1e-9, `${who(states)}: ${what} at ${x.toFixed(2)}, ${y.toFixed(2)} is off the sheet`);
    const box = (t, what) => { inside(t.x - t.w / 2, t.y - t.h / 2, 0, what); inside(t.x + t.w / 2, t.y + t.h / 2, 0, what); };
    for (const s of L.states) { inside(s.x, s.y, R, `the circle of ${s.id}`); box(s.tag, `the note of ${s.id}`); for (const p of s.mark.pts) inside(p[0], p[1], .05, `the sign of ${s.id}`); inside(s.seat.x, s.seat.y, 0, 'the dot'); }
    for (const [from, to] of all) { for (const p of L.route(from, to).pts) inside(p[0], p[1], .05, `the line from ${from} to ${to}`); for (const l of [['a'], AB]) box(L.label(from, to, l), `the letters of ${from} to ${to}`); }
    for (const s of L.states) for (const l of AB) { const t = L.stub(s.id, l); inside(t.ask.x, t.ask.y, t.ask.r, `the «?» of ${s.id}`); box(t.label, `the letter asked of ${s.id}`); }
    /* 390 px across: under 19 units a letter of an arrow is still 15 px, and a note 12 */
    assert.ok(b.w < 19 && b.h < 15, `${who(states)}: the sheet is ${b.w.toFixed(1)} by ${b.h.toFixed(1)}: on a phone its letters get too small`);
    assert.deepEqual(layout({ states, alphabet: AB, pad: PAD }).box, b);
  }
  const lone = layout({ states: [{ id: 'p', note: 'Προσβεβλημένος', x: 0, y: 0, stubs: { a: 90 } }], alphabet: AB, r: 1, pad: 0 }), tag = lone.states[0].tag, piece = lone.stub('p', 'a');
  assert.ok(tag.w > 2 && lone.box.x <= tag.x - tag.w / 2 && lone.box.x + lone.box.w >= tag.x + tag.w / 2, 'a note that is wider than its circle');
  assert.ok(piece.ask.x > 2 && lone.box.x + lone.box.w >= piece.ask.x + piece.ask.r, 'a piece that leaves outwards');
  const bare = layout({ states: [{ id: 'p', x: 3, y: 4 }], alphabet: AB, r: 1, pad: 0 }).box;
  assert.ok(bare.x <= 2 && bare.y <= 4 - 2.147 && bare.x + bare.w >= 4 && bare.y + bare.h >= 5, 'one circle alone, its loop above it');
  assert.deepEqual(layout().box, { x: -PAD, y: -PAD, w: 2 * PAD, h: 2 * PAD }, 'and nobody at all');
});

test('three in a row: the long arrow goes round the one in the middle, each direction on its own side', () => {
  const L = layout({ states: row, alphabet: AB, r: 1 }), far = L.route('p', 'r'), back = L.route('r', 'p');
  assert.equal(L.route('p', 'q').bow, 0); assert.equal(L.route('q', 'r').pts.length, 2);
  assert.ok(far.bow > 0 && back.bow > 0);
  for (const p of dots(far.pts)) { assert.ok(Math.hypot(p.x - 6, p.y) >= 1.3 - 1e-9, 'it keeps away from the middle one'); assert.ok(p.y > 0, 'eastwards it goes round below'); }
  for (const p of dots(back.pts)) assert.ok(p.y < 0 && Math.hypot(p.x - 6, p.y) >= 1.3 - 1e-9, 'westwards above');
  for (const way of [far, back]) for (const [i, c] of [[0, way === far ? row[0] : row[2]], [way.pts.length - 1, way === far ? row[2] : row[0]]]) assert.ok(Math.abs(Math.hypot(way.pts[i][0] - c.x, way.pts[i][1] - c.y) - 1) < 1e-9, 'from circle to circle');
  const label = L.label('p', 'r'), top = Math.max(...far.pts.map(p => p[1]));
  assert.ok(label.y - label.h / 2 > top && Math.abs(label.x - 6) < .01, 'its letters are outside the bend');
  for (const [from, to] of pairs(L.states)) for (const s of L.states) assert.ok(off(L.label(from, to), s.x, s.y) > 1, `the letters of ${from} to ${to} are on ${s.id}`);
});

test('a bend leaves room for the note and the loop of whoever it goes round, and whoever says which arrows may come gets a smaller sheet', () => {
  const noted = row.map((s, i) => ({ ...s, note: ['Ήσυχος', 'Έτοιμος', 'Προσβεβλημένος'][i] })), gap = (a, b) => Math.min(...dots(a, .05).flatMap(p => dots(b, .05).map(q => Math.hypot(p.x - q.x, p.y - q.y))));
  /* the machine of June 2026, 1α: every a just after a b */
  const june = [['p', 'r'], ['p', 'q'], ['q', 'p'], ['q', 'q'], ['r', 'r']], all = layout({ states: noted, alphabet: AB, r: 1 }), few = layout({ states: noted, alphabet: AB, r: 1, may: june });
  assert.ok(gap(all.route('r', 'p').pts, all.route('q', 'q').pts) > .2, 'westwards the long arrow goes over the loop of the middle one');
  assert.ok(gap(all.route('p', 'r').pts, all.route('q', 'q').pts) > 2, 'eastwards it is nowhere near it');
  const far = few.route('p', 'r');
  for (const p of dots(far.pts)) assert.ok(Math.hypot(p.x - 6, p.y) > 2.05, 'the bend is wide');
  for (const L of [all, few]) for (const s of L.states) {
    assert.ok(Math.abs(s.tag.x - s.x) < 1e-9 && s.tag.y > s.y + 1, `${s.note} is under the middle of its circle`);
    for (const [from, to] of L === few ? june : pairs(L.states)) assert.ok(Math.min(...dots(L.route(from, to).pts).map(p => off(s.tag, p.x, p.y))) > .15, `${s.note} is on the line from ${from} to ${to}`);
    for (const l of AB) { const t = L.stub(s.id, l); for (const o of L.states) assert.ok(off(o.tag, t.ask.x, t.ask.y) > t.ask.r && between(t.label, o.tag) > .05, `the piece asked of ${s.id} is on the note ${o.note}`); }
  }
  assert.ok(few.box.h < all.box.h - .4 && few.box.w <= all.box.w, `without the arrows that never come the sheet is smaller: ${few.box.h} and ${all.box.h}`);
  assert.equal(few.state('p').mark.deg, 270);
});

test('the ring goes from left to right, and from top to bottom where two stand above each other', () => {
  const L = layout({ states: FIRST, alphabet: AB });
  assert.deepEqual(L.order(), ['hurt', 'calm', 'sulky']);
  assert.deepEqual(L.order(['sulky', 'hurt']), ['hurt', 'sulky']);
  assert.deepEqual(layout({ states: [{ id: 'low', x: 0, y: 2 }, { id: 'high', x: 0, y: -2 }, { id: 'left', x: -1, y: 9 }] }).order(), ['left', 'high', 'low']);
  assert.equal(L.state('nobody'), null); assert.equal(L.route('calm', 'nobody'), null); assert.equal(L.stub('nobody', 'a'), null);
});

test('rim() counts its degrees clockwise from the top, and the dot sits in its circle above the name', () => {
  const c = { x: 1, y: 1 };
  for (const [deg, x, y] of [[0, 1, 0], [90, 2, 1], [180, 1, 2], [270, 0, 1]]) { const p = rim(c, deg, 1); assert.ok(Math.abs(p.x - x) < 1e-9 && Math.abs(p.y - y) < 1e-9, `${deg}°`); }
  for (const s of layout({ states: FIRST, alphabet: AB }).states) assert.ok(s.seat.x === s.x && s.seat.y < s.y - R * .3 && s.seat.y > s.y - R * .7);
});
