/* Friends on both sides of a border (online/room.js, src/online, «next door»): the place behind it is drawn beside one's own, and whoever is there is seen there, and stepping over changes nothing for the other. What each pair hears of each
   other, through every change; two on a bridge, on lines that are quick and slow, with every single picture looked at (test/kit/bridge.js); and pages that are still open from before (test/kit/old). */
import test from 'node:test';
import assert from 'node:assert/strict';
import { OFF, createBridge, createRoom } from './kit/bridge.js';
import { box } from '../src/engine/physics.js';
const { DASH, RUN } = await import('../src/player/motor.js');

/* ---------- The room ---------- */
/** Somebody at the room, who keeps what he hears, and knows of the others what he has been told. */
function guest(r) {
  const g = { said: [], knows: new Map(), at: null, sees: null, looks: 0, style: 0, name: '' }, line = r.call(t => { const a = JSON.parse(t); if (a[0] === 'you') g.id = a[1]; else if (a[0] === 'here') g.here = a[1]; else { g.said.push(a); if (a[0] === 'in') g.knows.set(a[1], a.slice(2)); else if (a[0] === 'out') g.knows.delete(a[1]); } });
  g.ws = line.ws; g.say = (...a) => line.say(JSON.stringify(a)); g.since = () => g.said.splice(0);
  return g;
}
const S = [1, 2, 3, 4, 5, 1, 0, 16];
/** By the words of the rule, and not by those of the room: who hears whom. */
const plays = g => g.at && !g.looks, hears = (y, x) => !!y.at && !!plays(x) && [y.at, y.sees].includes(x.at);

test('whoever sees into a place hears of who is there; the other hears only that somebody looks on, until he sees back; and somebody deaf is said to be so', () => {
  const r = createRoom(), a = guest(r), b = guest(r), c = guest(r); a.say('at', 'k25/coast', 1); b.say('at', 'k25/plain', 2); c.say('at', 'yard', 3);
  assert.deepEqual([a.since(), b.since(), c.since()], [[['came', b.id, ''], ['came', c.id, '']], [['came', c.id, '']], []]);
  a.say('sees', 'k25/plain'); assert.deepEqual(a.since(), [['in', b.id, 2, 'k25/plain', '', 0, 1]], 'he sees her, and she is deaf to him'); assert.deepEqual(b.since(), [['in', a.id, 1, 'k25/plain', '', 1]], 'somebody looks on, as from the start screen, in her own place');
  b.say(...S); assert.deepEqual(a.since(), [[b.id, ...S]]); a.say(...S); assert.deepEqual(b.since(), [], 'nobody hears him');
  b.say('sees', 'k25/coast'); assert.deepEqual(b.since(), [['in', a.id, 1, 'k25/coast', '', 0]]); assert.deepEqual(a.since(), [['in', b.id, 2, 'k25/plain', '', 0]], 'not deaf any more: that is also when he has to say how he stands');
  a.say('at', 'k25/plain', 1, 'k25/coast'); assert.deepEqual(b.since(), [['in', a.id, 1, 'k25/plain', '', 0]], 'he steps over: only the place is new, and he is never out'); assert.deepEqual(a.since(), [['in', b.id, 2, 'k25/plain', '', 0]]);
  a.say('at', 'k25/coast', 1); assert.deepEqual(b.since(), [['in', a.id, 1, 'k25/coast', '', 0, 1]]); assert.deepEqual(a.since(), [['out', b.id], ['in', b.id, 2, 'k25/coast', '', 1]], 'back again, and he does not look round');
  b.say('sees', null); assert.deepEqual([a.since(), b.since()], [[['out', b.id]], [['out', a.id]]]); b.say('sees', null); assert.deepEqual([a.since(), b.since(), c.since()], [[], [], []], 'and whoever is in the yard has heard nothing of all that');
  /* Whoever goes takes with him that he looked on. */
  a.say('sees', 'k25/plain'); b.since(); r.room.webSocketClose(a.ws); assert.deepEqual(b.since(), [['out', a.id], ['went', a.id, '']]);
});

test('every pair, through every change: each knows of the others exactly what he should, hears it once, and only a fresh start breaks an unbroken view. Also when the room has slept', () => {
  let dice = 5; const rnd = n => (dice = dice * 16807 % 2147483647) % n, P = ['a', 'b', 'c'];
  for (let round = 0; round < 60; round++) {
    const r = createRoom(), all = Array.from({ length: 2 + round % 3 }, () => guest(r)); let steps = 0;
    for (; steps < 60; steps++) {
      const g = all[rnd(all.length)], before = all.map(y => all.map(x => [hears(y, x), JSON.stringify(y.knows.get(x.id))])), what = g.at ? ['at', 'sees', 'sees', 'look', 'style', 'name', 'say'][rnd(7)] : ['at', 'look'][rnd(2)], p = P[rnd(3)], q = [null, ...P][rnd(4)], again = what === 'at' && plays(g) && g.at === p; for (const o of all) o.since();
      if (what === 'at') { Object.assign(g, { at: p, sees: q, looks: 0, style: rnd(9) }); g.say('at', p, g.style, ...q ? [q] : []); } else if (what === 'look') { Object.assign(g, { at: p, sees: null, looks: 1 }); g.say('look', p); } else if (what === 'sees') { g.sees = q; g.say('sees', q); } else if (what === 'style') g.say('style', g.style = rnd(9)); else if (what === 'name') g.say('name', g.name = `n${rnd(4)}`); else g.say(...S.with(1, steps));   /* a new position, always: a repeated answer may go only once */
      if (rnd(9) === 0) r.sleeps();
      for (const [i, y] of all.entries()) for (const [j, x] of all.entries()) {
        if (x === y) continue;
        const said = y.said.filter(a => a[0] === 'in' || a[0] === 'out' ? a[1] === x.id : false).map(a => a[0]), told = y.knows.get(x.id), n = `round ${round}, step ${steps}: ${what} ${p} ${q}, ${JSON.stringify([y, x].map(o => [o.at, o.sees, o.looks]))}`;
        assert.deepEqual(told, hears(y, x) ? [x.style, x.at, x.name, 0, ...hears(x, y) ? [] : [1]] : hears(x, y) ? [x.style, y.at, x.name, 1] : undefined, n);
        if (before[i][j][0] && hears(y, x)) assert.deepEqual(said.includes('out'), !!again && x === g, n); assert.ok(said.length <= 2, n);
        if (g !== x && g !== y) assert.deepEqual(said, [], `it was no business of theirs. ${n}`); else if (!['at', 'look'].includes(what) && before[i][j][1] === JSON.stringify(told)) assert.deepEqual(said, [], `nothing is new. ${n}`);
        if (!before[j][i][0] && hears(x, y)) assert.ok(said.includes('in'), `whom somebody begins to see has to say how he stands. ${n}`);
        assert.equal(y.said.some(a => a[0] === x.id), what === 'say' && x === g && hears(y, x), n);
      }
    }
    assert.ok(all.every(g => g.ws.shut === undefined));
  }
});

test('what is no word of ours is shown the door here too, and what he is told when he looks on is no pigeon', () => {
  for (const bad of [['sees'], ['sees', 'X'], ['sees', 7], ['sees', 'a', 'b'], ['at', 'yard', 1, '<b>'], ['at', 'yard', 1, 'a', 'b'], ['at', 'yard', 1, 4], ['look', 'yard', 1]]) { const r = createRoom(), g = guest(r); g.say('at', 'yard', 1); g.say(...bad); assert.equal(g.ws.shut, 1008, JSON.stringify(bad)); }
  const r = createRoom(), g = guest(r); g.say('sees', 'yard'); g.say('at', 'yard', 1, null); assert.equal(g.ws.shut, undefined);
});

/* ---------- Two on the bridge ---------- */
const LINES = [[40, 30], [180, 40]], STEP = RUN / 60 * 1.25;   /* as in test/online.test.js: a clock that puts itself right may go a little faster */
/** Looks at every picture that `she` has of `he`: always one pigeon, itself, on the floor, with its shadow, its name and its words, and no further from the last picture than he can run. */
function watch(she, he, most = STEP) {
  const w = { n: 0, far: 0, homes: new Set(), acts: new Set(), last: null };
  w.look = () => {
    const s = she.sees(he), n = `picture ${w.n}, he is in ${he.name}, she in ${she.name}`; assert.ok(s, `he is gone. ${n}`); assert.equal(s.pigeons, w.others ?? 1, n); assert.ok(s.here, `not in her scene. ${n}`); w.v ??= s.v; assert.equal(s.v, w.v, `another one. ${n}`);
    assert.ok(Math.abs(s.y) < .02 && Math.abs(s.shadow.y - .015) < .001 && Math.hypot(s.shadow.x - s.x, s.shadow.z - s.z) < .001, `off the floor: ${s.y}, ${JSON.stringify(s.shadow)}. ${n}`); assert.ok(s.head > 1.1 && s.head < 2.1, `his words hang at ${s.head}. ${n}`); assert.ok(s.v.far < 40 && Math.abs(s.v.far - Math.hypot(s.x - she.spot().x, s.z - she.spot().z)) < .3, n);
    if (w.last) { const d = Math.hypot(s.x - w.last.x, s.z - w.last.z); w.far = Math.max(w.far, d); assert.ok(d < most, `he hops ${(d * 100).toFixed(1)} cm. ${n}`); }
    w.n++; w.last = s; w.homes.add(s.home); w.acts.add(s.act);
  };
  return w;
}

for (const [slow, more] of LINES) {
  test(`one steps over and comes back, on a line of ${slow} ms, and nothing changes for the other: no picture without him, no hop, no second one, and his feet never stop`, () => {
    for (const seed of [3, 71, 977]) {
      const w = createBridge({ slow, more, seed }), he = w.join({ z: 9 }), she = w.join({ z: 7, x: 1.5 }); w.frames(150); const sees = watch(she, he), back = watch(he, she); let late = 0; const was = [];
      const both = () => { sees.look(); back.look(); was.push(he.spot().z); if (was.length > 60) late = Math.max(late, Math.min(...was.slice(-60).map(z => Math.abs(z - sees.last.z)))); };
      he.want.z = -1; w.frames(60, null, both); sees.acts.clear(); w.frames(150, null, both); assert.equal(he.name, 'b'); assert.deepEqual([...sees.acts], ['run'], 'he runs all the way'); assert.ok(sees.last.z < -3);
      he.want.z = 0; w.frames(60, null, both); assert.ok(Math.abs(sees.last.z - he.spot().z) < .02, 'he stands there where he stands'); he.want.z = 1; w.frames(200, null, both); assert.equal(he.name, 'a'); he.want.z = 0; w.frames(60, null, both); assert.ok(Math.abs(sees.last.z - he.spot().z) < .02);
      assert.deepEqual([...sees.homes].sort(), ['a', 'b']); assert.deepEqual([...back.homes], ['a'], 'and she is where she was'); assert.ok(late < .06, `${late.toFixed(2)} m from anywhere he has been`); assert.deepEqual([he.gone, she.gone], [[], []], 'nobody has taken their words away');
      assert.deepEqual(he.words.filter(a => a[0] !== 'name'), [['at', 'a', 0], ['sees', 'b'], ['at', 'b', 0, 'a'], ['at', 'a', 0, 'b']], 'one word for each step over');
    }
  });

  test(`both step over at the same moment, the same way and past each other, on a line of ${slow} ms`, () => {
    for (const seed of [5, 401]) for (const [at, z, to] of [['a', 6, -1], ['b', -6, 1]]) {
      const w = createBridge({ slow, more, seed }), he = w.join({ z: 6 }), she = w.join({ at, z, x: 1.5 }); w.frames(150); const a = watch(he, she), b = watch(she, he);
      he.want.z = -1; she.want.z = to; w.frames(210, null, () => { a.look(); b.look(); }); assert.equal(he.name, 'b'); assert.equal(she.name, to < 0 ? 'b' : 'a'); assert.ok(Math.abs(he.crossed - she.crossed) < 20, 'at the same moment');
      he.want.z = she.want.z = 0; w.frames(60, null, () => { a.look(); b.look(); }); for (const [y, x] of [[he, she], [she, he]]) { const s = y.sees(x), p = x.spot(); assert.ok(Math.hypot(s.x - p.x, s.z - p.z) < .02); }
    }
  });
}

test('to and fro over the line, again and again, also while the last word of it is still on its way', () => {
  const w = createBridge({ slow: 180, more: 30, seed: 12 }), he = w.join({ z: 3 }), she = w.join({ z: 5, x: 2 }); w.frames(150); const a = watch(he, she), b = watch(she, he); he.want.z = -1;
  w.frames(2400, i => { if (i % 60 === 0) { he.want.z = he.spot().z > 0 ? -1 : 1; if (i % 180 === 0) she.want.z = she.spot().z > 0 ? -1 : 1; } }, () => { a.look(); b.look(); }); assert.ok(he.words.length > 15, `${he.words.length}`);
});

test('of the copies an old page sends only one goes on, but a newcomer sees him even if he stands still', () => {
  const r = createRoom(), a = guest(r), b = guest(r), c = guest(r), d = guest(r);
  for (const g of [a, b, c]) g.say('at', 'a', 1);
  b.since(); a.say(...S); a.say(...S.with(0, 2)); assert.deepEqual(b.since(), [[a.id, ...S]]);
  d.say('at', 'a', 2); d.since(); a.say(...S.with(0, 3)); assert.deepEqual(d.since(), [[a.id, ...S.with(0, 3)]]);
});

for (const old of [false, true]) test(`with fifty-nine others watching both sides he can run to and fro on ${old ? 'an old' : 'a new'} page without being thrown out`, () => {
  const w = createBridge({ more: 0 }), he = w.join({ z: 2, old }); let heard = 0;
  /* They need no pictures of their own. Count what one hears and what he has sent: an old page still answers fifty-nine times. */
  for (let i = 0; i < 59; i++) w.call(t => { if (!i && typeof JSON.parse(t)[0] === 'number') heard++; }).say('["at","a",0,"b"]');
  he.dash = true; w.frames(590, () => { he.want.z = he.name === 'a' ? -1 : 1; });
  assert.ok(he.words.filter(a => a[0] === 'at').length > 10); assert.equal(w.lines[0].shut, undefined);
  assert.ok(heard > 50 && heard <= 250, String(heard)); if (!old) assert.ok(he.said.length <= 250, String(he.said.length));
});

test('nobody asks the ground for walls all the way to somebody too far away to draw', () => {
  const w = createBridge(), she = w.join({ z: 6 }), he = w.join({ at: 'b', x: 300, z: -6 }); let asked = 0;
  const high = w.join({ at: 'b', z: -6 }); high.m.body.y = 500;
  she.rooms.b.place.world.ground = () => { asked++; }; w.frames(120);
  assert.ok(she.online.all.get(high.id).far > 250);
  assert.ok(she.online.all.get(he.id).far > 250); assert.equal(asked, 0);
});

test('one goes through a door: he is gone at once and leaves nothing behind, in either scene, and is there again when he comes', () => {
  const empty = p => Object.values(p.rooms).every(r => r.place.scene.children.every(c => c.name === 'beside'));
  for (const from of ['a', 'b']) {
    const w = createBridge(), he = w.join({ at: from, z: from === 'a' ? 6 : -6 }), she = w.join({ z: 8, x: 1 }); w.frames(150); assert.ok(she.sees(he) && he.sees(she)); she.gone.length = 0;
    he.door('yard', 0, 0); assert.equal(he.online.all.size, 0, 'he has left everybody'); w.frames(20); assert.equal(she.online.all.size, 0); assert.deepEqual(she.gone, [he.id]); assert.ok(empty(she) && empty(he)); const n = he.said.length + she.said.length; he.want.x = she.want.x = 1; w.frames(60); assert.equal(he.said.length + she.said.length, n, 'and nobody says anything to nobody');
    he.want.x = she.want.x = 0; he.door('b', 0, -7); w.frames(150); assert.equal(she.sees(he)?.home, 'b', 'he has come into the plain another way'); assert.equal(he.sees(she)?.home, 'a');
    /* Into the very place he sees into, and into the one he is in already («Ξεκίνα πάλι»): that is a door too, everybody is dropped, and everybody has to say again how he stands. */
    he.door('a', 0, 6); assert.equal(he.online.all.size, 0); w.frames(60); assert.ok(he.sees(she) && she.sees(he)); he.door('a', 1, 5); assert.equal(he.online.all.size, 0); w.frames(60); assert.ok(he.sees(she)?.pigeons === 1 && she.sees(he)?.pigeons === 1);
  }
});

test('who stands still beside the border is seen by whoever comes, and is gone with the place he is in; and nobody talks to the deaf', () => {
  /* She is on a weak computer: she sees over from 16 m, he from 46. */
  const w = createBridge(), he = w.join({ z: 60 }), she = w.join({ at: 'b', z: -22, see: 16 }); w.frames(200); assert.equal(he.online.all.size + she.online.all.size, 0); assert.equal(he.said.length + she.said.length, 0);
  he.door('a', 0, 20); w.frames(150); assert.equal(he.sees(she)?.home, 'b', 'she has not moved, and he sees her'); assert.equal(she.online.all.size, 0, 'she does not see him'); const n = he.said.length; he.want.x = 1; w.frames(120); assert.equal(he.said.length, n, 'so he says nothing'); he.want.x = 0; const m = she.said.length; assert.ok(m > 0); she.want.x = 1; w.frames(60); assert.ok(she.said.length > m + 5, 'and she does, although she sees nobody'); she.want.x = 0;
  she.door('b', 0, -8); w.frames(150); assert.equal(she.sees(he)?.home, 'a', 'now she does'); assert.ok(he.said.length > n);
  /* He walks away until the plain is not drawn any more. */
  he.gone.length = 0; he.want.z = 1; let pictures = 0; w.frames(600, null, () => { const on = he.beside.on; if (on) { assert.ok(he.online.all.has(she.id)); pictures++; } else assert.equal(he.online.all.size, 0, 'she goes with the place she is in'); }); assert.ok(pictures > 100 && !he.beside.on); assert.deepEqual([...new Set(he.gone)], [she.id]);
  /* The line breaks and is picked up again: he says in one word where he is and what he sees. */
  he.want.z = 0; he.door('a', 0, 9); w.frames(150); const { end } = he; he.words.length = 0; end.onopen(); assert.deepEqual(he.words.at(-1), ['at', 'a', 0, 'b']);
});

test('who is next door is thin air, but whoever has been pushed or knocked over the border lies in both games at the same spot', () => {
  /* She stands behind the line, he runs at her from this side. */
  { const w = createBridge(), he = w.join({ z: .4 }), she = w.join({ at: 'b', z: -.5 }); w.frames(150); he.dash = true; he.want.z = -1; w.frames(60, null, () => { if (he.name === 'a') { assert.equal(he.told.whom, 0); assert.ok(!he.online.all.get(she.id).firm); } }); assert.equal(he.name, 'b'); }
  for (const slow of [40, 180]) for (const dash of [false, true]) {
    const w = createBridge({ slow, seed: 9 }), he = w.join({ z: 6 }), she = w.join({ z: dash ? .6 : 1.4 }); w.frames(150); assert.equal(she.name, 'a'); const last = he.sees(she).z; let hurt = false, pushed = 0; he.dash = dash; he.want.z = -1;
    w.frames(120, i => { if (he.told.whom) pushed++; if (she.m.doing?.name === 'hurt') hurt = true; if (dash && (hurt || he.told.hard)) he.want.z = 0; if (!dash && she.name === 'b') he.want.z = 0; }); he.want.z = 0; w.frames(300, () => { if (she.m.doing?.name === 'hurt') hurt = true; });
    const n = `${slow} ms${dash ? ', knocked over' : ''}`; assert.ok(pushed > 3, n); assert.equal(hurt, dash, n); assert.equal(she.name, 'b', `she is over the line, ${n}: ${she.spot().z.toFixed(2)}`); const s = he.sees(she), p = she.spot(); assert.ok(p.z < last - 1.5, n); assert.ok(Math.hypot(s.x - p.x, s.z - p.z) < .03, `${n}: he sees her at ${s.z.toFixed(2)}, and she is at ${p.z.toFixed(2)}`);
  }
});

test('he steps over while the other flies, sits there or is pushed, and everything of that goes with him', () => {
  let kept = 0;
  for (const when of [4, 16, 40, 80]) {
    const w = createBridge({ slow: 100, seed: 31 }), he = w.join({ z: 3.4 }), she = w.join({ z: 1.6, x: .1 }); w.frames(150); he.dash = true; he.want.z = -1; let hit = -1, last = null, far = 0, n = 0;
    let does = null, was = 'a';
    w.frames(240, i => { if (hit < 0 && he.told.hard) { hit = i; he.want.z = 0; he.dash = false; } if (hit >= 0 && i === hit + when) he.want.z = -1; if (he.name === 'b') he.want.z = 0; }, () => { const s = he.sees(she); assert.ok(s, `she is gone, ${when} frames after`); assert.equal(s.pigeons, 1); if (last && hit >= 0) far = Math.max(far, Math.hypot(s.x - last.x, s.z - last.z)); last = s; n++; const { doing } = s.v.m; if (he.name !== was && doing && does?.part === doing.part) { assert.equal(doing, does, 'what she is in the middle of does not begin again'); kept++; } was = he.name; does = doing; });
    assert.ok(hit > 0 && he.name === 'b' && n === 240, `${when}: he is in ${he.name}`); assert.ok(far < RUN * DASH / 60 * 1.6, `${when}: ${(far * 100).toFixed(1)} cm in one picture`); w.frames(200); const s = he.sees(she), p = she.spot(); assert.ok(Math.hypot(s.x - p.x, s.z - p.z) < .03, `${when}`);
  }
  assert.ok(kept > 0);
});

test('he stands on the floor and in the light of the place where he is; behind a wall of it he has his arrow, and nobody reads his words through it', () => {
  const w = createBridge(), he = w.join({ at: 'b', z: -6 }), she = w.join({ z: 6 }), { place } = she.rooms.b, asked = []; place.world.solids.push(box(-103, -97, -48, -44, -3, -2.2)); place.lightAt = (x, z) => { asked.push([x, z]); return .3; }; she.rooms.a.place.lightAt = () => { throw new Error('her own light'); };
  he.m.body.y = he.m.body.ground = -2.2; he.rooms.b.place.world.solids.push(...place.world.solids); w.frames(150); const s = she.sees(he); assert.ok(Math.abs(s.y - .8) < .02 && Math.abs(s.shadow.y - .815) < .002, `${s.y}: on what stands there, 80 cm high`); assert.ok(Math.abs(asked.at(-1)[0] + OFF.x) < .01 && Math.abs(asked.at(-1)[1] + 6 + OFF.z) < .01);
  assert.equal(s.v.walled, false); place.world.solids.push(box(-110, -90, -43.5, -43, -3, 3)); w.frames(40); assert.equal(she.sees(he).v.walled, true); assert.equal(she.online.head(he.id, {}), null);
});

test('of all who are drawn those next door are some: a weak computer draws no more of them together than before', () => {
  const w = createBridge(), she = w.join({ z: 6 }); for (let i = 0; i < 5; i++) { w.join({ z: 7, x: i - 2.5 }); w.join({ at: 'b', z: -6, x: i - 2.5 }); } w.frames(200); assert.equal(she.online.all.size, 10); for (const [step, n] of [['sharp', 6], ['normal', 6], ['low', 4]]) { she.step = step; w.frames(60); assert.equal(she.drawn, n, step); }
});

/* ---------- Pages from before ---------- */
test('an old page beside a new one, with the new room: in one place they see each other as before, over the border the old one sees nobody, and nobody is thrown out', () => {
  for (const [slow, more] of LINES) {
    const w = createBridge({ slow, more, seed: 23 }), he = w.join({ z: 6 }), old = w.join({ z: 8, x: 1.5, old: true }), other = w.join({ z: 8, x: -2, old: true }); w.frames(150); for (const [a, b] of [[he, old], [old, he], [old, other], [other, old]]) assert.ok(a.sees(b));
    const his = watch(he, old); his.others = 2; const kin = watch(old, other); he.want.z = -1; w.frames(30, null, () => { his.look(); assert.ok(old.sees(he)); }); w.frames(120, null, i => his.look()); assert.equal(he.name, 'b'); assert.equal(old.sees(he), null, 'he has gone into another place'); assert.equal(old.online.all.has(he.id), false); assert.deepEqual(old.gone, [he.id], 'and his words with him');
    he.want.z = 0; old.want.x = 1; w.frames(60, null, () => his.look()); old.want.x = 0; w.frames(60, null, () => his.look()); kin.look(); const s = he.sees(old), p = old.spot(); assert.ok(Math.hypot(s.x - p.x, s.z - p.z) < .02, 'the new one sees the old one walk, over there'); assert.ok(old.said.length > 5 && old.said.every(a => a[0] === 'a'));
    he.want.z = 1; w.frames(150); he.want.z = 0; w.frames(60); assert.equal(he.name, 'a'); const back = old.sees(he), at = he.spot(); assert.ok(Math.hypot(back.x - at.x, back.z - at.z) < .02, 'and there he is again');
    /* The old one steps over himself: that is a door to him. */
    old.want.z = -1; w.frames(200); old.want.z = 0; w.frames(60); assert.equal(old.name, 'b'); assert.equal(old.online.all.size, 0); assert.equal(he.sees(old)?.home, 'b'); old.door('yard', 0, 0); w.frames(40); assert.equal(he.online.all.has(old.id), false); assert.ok(w.lines.every(l => l.shut === undefined));
  }
});

test('an old page forgets a knock when the other begins anew in the same place', () => {
  const w = createBridge({ more: 0 }), he = w.join({ z: 6, old: true }), she = w.join({ z: 4, old: true });
  w.frames(100); he.want.z = -1; he.dash = true; w.frames(18); assert.ok(he.told.hard);
  const heard = []; he.heard = a => { if (a[1] === she.id) heard.push(a[0]); };
  she.door('a', 10, 8); he.want.z = 0; w.frames(50);
  assert.deepEqual(heard, ['out', 'in']); assert.deepEqual(he.gone, [she.id]); assert.equal(he.sees(she).x, 10); assert.equal(he.sees(she).does, null);
});

test('old pages by themselves hear from the new room what they heard from the old one', () => {
  const w = createBridge(), a = w.join({ z: 6, old: true }), b = w.join({ z: 8, x: 1, old: true }), heard = [[], []]; [a, b].forEach((p, i) => { p.heard = m => { if (m[0] === 'in' || m[0] === 'out') heard[i].push(m.map((x, k) => k === 1 ? '' : x)); }; }); w.frames(60);
  assert.deepEqual(heard[1], [['in', '', 0, 'a', '', 0]]); assert.deepEqual(heard[0], [['in', '', 1, 'a', '', 0]]); a.door('b', 0, -9); w.frames(60); assert.deepEqual(heard[1].at(-1), ['out', '']); assert.equal(b.online.all.size, 0); a.door('a', 0, 5); w.frames(60); assert.deepEqual(heard[1].at(-1), ['in', '', 0, 'a', '', 0]); assert.ok(a.sees(b) && b.sees(a));
  a.door('a', 2, 5); w.frames(60); assert.ok(a.sees(b) && b.sees(a), 'again into the place he is in: both say anew how they stand'); const s = b.sees(a), p = a.spot(); assert.ok(Math.hypot(s.x - p.x, s.z - p.z) < .02);
});

/* The page just before the book changed (43a1bbe) already knew both sides of the border. Join it to today's room, and today's page to its room.
   Keep the messages at the socket separate from those the page understands. */
test('a page from yesterday ignores both new words and shows a reader at the height of his seat', async () => {
  const { createLine, unpack } = await import('./kit/old/joined.js'), { createReader } = await import('./kit/old/reader.js');
  const { standing } = await import('../src/online/word.js'), { pack } = await import('../src/online/line.js'), { avatar } = await import('../src/player/avatar.js'), { motor } = await import('../src/player/motor.js'), { mime } = await import('../src/online/others.js');
  const r = createRoom(), heard = [], sent = [];
  let end;
  const line = createLine({ url: 'local', hear: a => heard.push(a), later() {}, never() {}, Socket: class {
    constructor() { end = this; this.readyState = 1; }
    send(text) { wire.say(text); }
  } });
  line.at('k25/town', 2); line.open();
  const wire = r.call(data => { sent.push(JSON.parse(data)); end.onmessage({ data }); });
  end.onopen();
  const b = guest(r); b.say('name', 'Μαρία'); b.say('at', 'k25/town', 3);
  const m = motor(5, 2, 0, 14.47); m.doing = { name: 'seat', part: 1 };
  const word = pack(m, { reads: true }, 50);
  assert.ok(standing(word)); b.say(...word);
  const s = unpack(heard.at(-1).slice(1));
  assert.deepEqual([s.y, s.doing, s.reads, s.free], [14.47, 'seat', true, false]);
  const a = avatar(), other = motor(0, 0), reader = createReader(a);
  mime(other, s, 0, .1); a.show(other, .1); reader.begin(Infinity); reader.step(.1, s.reads, other);
  assert.equal(a.root.position.y, 14.47); assert.ok(reader.on && a.model.joints.hips.position.y < .35);
  reader.end(); a.free();
  r.room.webSocketClose(b.ws);
  const notices = l => l.filter(([w]) => w === 'came' || w === 'went');
  assert.deepEqual(notices(sent), [['came', b.id, 'Μαρία'], ['went', b.id, 'Μαρία']]);
  assert.deepEqual(notices(heard), []); assert.equal(line.others, 0);
});

test('with the room of yesterday the count and the chat still work, without a line about anybody arriving or going', async () => {
  const { Room } = await import('./kit/old/room.js'), { createOnline } = await import('../src/online/online.js'), { createLine } = await import('../src/online/line.js');
  const r = createRoom(), counts = [], lines = [], came = [];
  r.room = new Room(r.room.ctx, {});
  let end;
  const online = createOnline({ style: 2, count: n => counts.push(n), came: line => came.push(line), said: line => lines.push(line), line: o => createLine({ ...o, url: 'local', later() {}, never() {}, Socket: class {
    constructor() { end = this; this.readyState = 1; }
    send(text) { wire.say(text); }
  } }) });
  online.enter('k25/town', {}); online.open();
  const wire = r.call(data => end.onmessage({ data })); end.onopen();
  const b = guest(r); b.say('name', 'Μαρία'); b.say('at', 'yard', 2); b.say('say', 'γεια');
  assert.equal(counts.at(-1), 1); r.room.webSocketClose(b.ws); assert.equal(counts.at(-1), 0);
  assert.deepEqual(lines, [{ id: b.id, name: 'Μαρία', text: 'γεια' }]); assert.deepEqual(came, []);
});
