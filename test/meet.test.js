/* Whoever the goal sends the player to can be spoken to at once, wherever they stand, walking or not (docs/feedback.md, 27). A friend was told to take the paper from Φανή and stood
   before her, and no E came: she was on her way to the door of her booth, there was no way for her between the shelf and the post, and she had to get there before she answered.
   Here the real places run in Node (test/kit/place.js), with everybody in them: in every state of Φανή, in every memory a player can have, and whatever cuts somebody's way off.
   Also leave during the last greeting, each trial at the bar and the writing of the sheet. */
import test from 'node:test';
import assert from 'node:assert/strict';
import { enter } from './kit/place.js';
import { walked } from './kit/road.js';
import { LIGHT as SAID, OVER, SHEET, TOLL } from '../src/courses/k25/coast/lines.js';
import { LIGHT, TOLLS, TURNSTILE } from '../src/courses/k25/coast/play.js';
import { free, route } from '../src/people/steer.js';
import { role } from '../src/people/cast.js';
import { box } from '../src/engine/physics.js';

const coast = await import('../src/courses/k25/coast/index.js');
const warn = console.warn; console.warn = (...a) => { if (!/finds no way|was put at/.test(a[0])) warn(...a); };   /* walls that nobody has built stand in these tests */

/* ---------- What a player remembers at each station ---------- */
const rails = Object.fromEntries(TURNSTILE.moves.map(([p, l]) => [`${p} ${l}`, true])), text = o => ({ n: 1, text: JSON.stringify(o) }), at = place => ({ at: { n: 1, text: place } });
const toll = finals => ({ toll: text({ moves: TOLLS.moves, start: TOLLS.start, finals }) });
const M = { hill: { seen: true, hill: 'new' } }; M.square = { seen: true, hill: 'told' }; M.heard = { ...M.square, heard: true }; M.met = { ...M.heard, met: true }; M.pier = { ...M.met, pier: true };
M.four = { ...M.pier, hands: 4, rails }; M.words = { ...M.four, letters: true }; M.learnt = { ...M.words, walked: 6 }; M.called = { ...M.learnt, called: true, light: text({ moves: LIGHT.moves }) };
M.lit = { ...M.called, lamp: true }; M.wish = { ...M.lit, wish: true }; M.last = { ...M.wish, told: true, ...toll(['locked']), ...at('tolls') }; M.down = { ...M.last, ...toll(TOLLS.finals), tried: { alarm: true, pass: true }, bridge: true };
const copy = o => JSON.parse(JSON.stringify(o)), PHONES = [[390, 844], [844, 390]];

const NAMES = [['fani', /(στη|από τη|δίνει η) Φανή/], ['argyris', /στον Αργύρη/], ['granny', /(στη|από τη|Ρώτα τη) γιαγιά, |^(Ρώτα τη|Μίλα στη) γιαγιά|από τη γιαγιά$|περιμένει η γιαγιά/]];
/** Whom a goal names: somebody to talk to, and not somebody who is only waited for or listened to. */
const named = goal => goal && !/^(Περίμενε|Άκου)/.test(goal.text) ? NAMES.find(([, r]) => r.test(goal.text))?.[0] ?? null : null, body = (g, id) => g.probe[id];
/** The player beside somebody, turned to them. near: how close. to: from there instead. */
function beside(g, id, { near = 1.15, to } = {}) {
  const b = body(g, id), d = Math.hypot(g.hero.x - b.x, g.hero.z - b.z) || 1, k = Math.min(1, near / d);
  if (to) g.stand(to.x, to.z); else if (d > near + .2) g.stand(d > 20 ? b.x + near * .9 : b.x + (g.hero.x - b.x) * k, d > 20 ? b.z + near * .4 : b.z + (g.hero.z - b.z) * k, 0, b.y);
  g.face(b);
}
/** He is there, and what is said to him as he comes is read. A goal stands for two seconds before the next one comes. */
async function arrives(g) { await g.run(.3); if (g.said.length || g.probe.talking) { await g.read(); await g.run(2.2); } }
/** Does E come, for as long as they are named? A moment is allowed, because nobody answers in the second after his own last word. */
async function answers(g, id, what, o) {
  const was = g.goal.text; let ok = false;
  for (let i = 0; i < 9 && !ok && g.goal?.text === was; i++) { beside(g, id, o); await g.run(.2); if (g.talking) await g.read(); beside(g, id, o); await g.run(1 / 60); ok = g.offered() === id; }
  assert.ok(ok || g.goal?.text !== was, `${what}: the goal says «${was}», and beside ${id} E is ${g.offered()} (Φανή: ${g.probe.her.at}, ${g.probe.fani?.x.toFixed(2)}, ${g.probe.fani?.z.toFixed(2)})`);
}

/** Until the tolls have done what he has laid, and all of it is said and read. */
async function settle(g) { for (let i = 0; i < 60; i++) { await g.read(); if (!g.probe.acting && !g.probe.talking) return; await g.run(.2); } }

test('from her place there is a way to the door of the booth and back, wide enough for her wings, and the player does not get in there', async () => {
  const g = await enter(coast, { mem: copy(M.lit) }), P = g.probe.P, { world } = g.place, her = role('fani').model, r = her.r * .8, body = { y: 1, h: her.tall * .9 };
  g.stand(0, -27); g.probe.fani.place(0, 30, 0, 1); await g.run(.1);
  const way = [P.fani, P.tollGap, P.tollCorner, P.tollDoor];
  for (let i = 1; i < way.length; i++) for (const [a, b] of [[way[i - 1], way[i]], [way[i], way[i - 1]]]) assert.ok(route(world, a, b, r, body).whole, `from ${a.x}, ${a.z} to ${b.x}, ${b.z}`);
  /* and from wherever the player has pushed her to */
  for (let x = 7.2; x < 8.8; x += .1) for (let z = -39.8; z < -38.8; z += .1) assert.ok(route(world, { x, y: 1, z }, P.tollGap, r, body).whole, `from ${x.toFixed(2)}, ${z.toFixed(2)}`);
  assert.ok(free(world, P.tollGap.x, P.tollGap.z, her.girth, 1, body.h), 'and between the shelf and the post there is room for her wings');
  assert.ok(!route(world, P.fani, P.tollCorner, .34, { y: 1, h: 1.65 }).whole, 'behind the booth there is no room for him and the camera');
});

/* Where she is in each state, and where he can stand beside her. 'sea' and 'boat': she is out on the water, and nobody gets there. */
const states = P => ({
  quay: [{ x: -20, z: 1.9 }, { x: -9.2, z: 1.97 }, { x: 0, z: -27 }], tolls: [P.fani, { x: 5, z: -38 }],
  door: [P.fani, { x: 9.4, z: -39.8, from: { x: 8.6, z: -39.2 } }, { ...P.tollGap, from: { x: 10.1, z: -39.8 } }, { ...P.tollCorner, from: { x: 10.1, z: -39.8 } }, { ...P.tollDoor, from: { x: 10.35, z: -40.1 } }],
  sill: [{ ...P.tollDoor, from: { x: 10.35, z: -40.1 } }], booth: [{ ...P.tollSeat, from: P.tollPay }, { ...P.tollSeat, from: { x: 7.4, z: -41.6 } }]
});
test('in every state of Φανή, and wherever she is in it, E comes as long as the goal names her', async () => {
  for (const [size, goal, mem] of [[[1280, 720], 'Μίλα στη Φανή, στα διόδια', M.lit], ...[[1280, 720], ...PHONES].map(s => [s, 'Πάρε το χαρτί που σου δίνει η Φανή', M.down])]) {
    const g = await enter(coast, { mem: copy({ ...mem, ...at('tolls') }), size }), { her, fani } = g.probe; await arrives(g);
    for (const [state, places] of Object.entries(states(g.probe.P))) for (const [i, p] of places.entries()) {
      await g.back({ mem: copy({ ...mem, ...at('tolls') }) }); await g.run(1.1); her.at = state;
      if (['booth', 'sill'].includes(state)) fani.aboard({ ...p, ground: 1 }); else fani.place(p.x, p.z, p.yaw ?? 0, 1);
      beside(g, 'fani', { to: p.from }); await g.run(.05); g.face(fani); await g.run(1 / 60);
      const now = g.goal.text, who = `${size.join('×')}, «${state}» ${i}`;
      assert.ok(now === goal || state === 'quay' && /^Περίμενε τη Φανή/.test(now), `${who}: ${now}`);
      assert.equal(g.offered(), 'fani', `${who}: «${now}», and E does not come (he ${g.hero.x.toFixed(2)}, ${g.hero.z.toFixed(2)}, she ${fani.x.toFixed(2)}, ${fani.z.toFixed(2)})`);
      const n = g.said.length; await g.act(); await g.run(.2); assert.equal(g.said[n]?.[0], 'Φανή', `${who}: and she says something`);
    }
  }
});

test('the evening of the friend: he builds the last circle, tries the tolls, the bridge comes down, and Φανή gives him the sheet at once', async () => {
  for (const [size, dawdle] of [[[1280, 720], 0], [PHONES[0], 9]]) {
    const g = await enter(coast, { mem: copy(M.last), size }), P = g.probe.P, { her } = g.probe, open = g.probe.F.tolls.where({ state: 'open' }), seen = new Set(); g.watch = () => { seen.add(her.at); };
    const locked = g.probe.F.tolls.where({ state: 'locked' }); g.stand(locked.x, locked.z); await g.run(.2); assert.notEqual(g.offered(), 'tolls-locked-final');
    await g.go(open.x, open.z, { near: .4 }); await g.read(); assert.equal(g.offered(), 'tolls-open-final'); await g.act(); assert.ok(JSON.parse(g.mem.toll.text).finals.includes('open')); await settle(g); await g.run(dawdle);
    assert.ok(await g.until(() => her.at === 'booth', 9), `${her.at}: she is behind her window soon, though he has not gone anywhere`);
    await settle(g); await g.go(5.9, -41.3, { near: .3 }); g.face({ x: 5.9, z: -45 }); await g.run(.1); assert.equal(g.offered(), 'under'); await g.act(); await g.run(1.5); await settle(g); assert.ok(g.mem.tried.alarm);
    await g.go(P.tollPay.x, P.tollPay.z, { near: .2 }); g.face(P.tollTray); await g.run(.1); assert.equal(g.offered(), 'pay', 'as long as he tries them, E at the window pays'); await g.act(); await g.run(1.5);
    await g.go(5.9, -41.2, { near: .3 }); await g.go(5.9, -43.8, { near: .3 }); for (let i = 0; i < 20 && (!g.mem.bridge || g.probe.acting); i++) { await g.read(); await g.run(1); } assert.ok(g.mem.bridge, 'the bridge is down'); await g.read(); await g.run(2.2);
    assert.equal(g.goal.text, 'Πάρε το χαρτί που σου δίνει η Φανή'); await g.go(P.tollPay.x, P.tollPay.z, { near: .3 }); g.face(P.tollSeat); await g.run(.1); assert.equal(g.offered(), 'fani'); await g.act(); await g.read(); await g.until(() => g.sheet, 5);
    assert.ok(g.sheet, 'the sheet lies there'); assert.ok(await g.until(() => her.at === 'tolls' && Math.hypot(g.probe.fani.x - P.fani.x, g.probe.fani.z - P.fani.z) < .3, 9), 'she has come out, and stands beside her booth');
    await g.go(-.5, -35.6, { near: .5 }); g.sheet.done(); await g.until(() => g.talking, 6); assert.ok(Math.hypot(g.probe.fani.x - g.hero.x, g.probe.fani.z - g.hero.z) < 5.2, 'and whoever says «Το έλυσες!» stands before him');
    await g.read(); assert.ok(g.mem.sheet); assert.deepEqual([...seen].sort(), ['booth', 'door', 'sill', 'tolls']);
  }
});

test('whoever waits for her on her very place, or in her way, does not keep her from arriving', async () => {
  for (const [name, spot] of [['on her place', { x: 7.95, z: -39.35 }], ['beside it', { x: 7.3, z: -38.9 }], ['where the road ends', { x: 0, z: -27 }], ['far off', { x: 18, z: -4 }]]) {
    const g = await enter(coast, { mem: copy({ ...M.lit, ...at('light') }) }), { her, fani, P } = g.probe;
    her.at = 'quay'; fani.place(-20, 1.9, 0, 1); g.stand(spot.x, spot.z); await g.run(1);
    assert.ok(await g.until(() => her.at === 'tolls', 60), `${name}: she is still at «${her.at}», ${fani.x.toFixed(1)}, ${fani.z.toFixed(1)}`); await g.run(2.4); assert.equal(named(g.goal), 'fani'); await answers(g, 'fani', name);
    if (name === 'on her place') { g.stand(2, -36); await g.run(4); assert.ok(Math.hypot(fani.x - P.fani.x, fani.z - P.fani.z) < .3, 'and as soon as he has gone she stands there'); }
  }
  /* in the gap before her door he can stand as long as he likes: she waits before him and answers there, or slips past */
  const g = await enter(coast, { mem: copy(M.down) }), { her, fani, P } = g.probe; g.leave(); await g.back(); await g.run(1.2); her.at = 'door'; fani.place(P.fani.x, P.fani.z, 0, 1);
  for (let i = 0; i < 8 && her.at === 'door'; i++) { g.stand(10.62, -40.1); await g.run(1); g.face(fani); await g.run(1 / 60); assert.ok(her.at !== 'door' || g.offered() === 'fani', `he stands in the gap, she is at ${fani.x.toFixed(2)}, ${fani.z.toFixed(2)}, and E is ${g.offered()}`); }
  g.stand(4, -37); assert.ok(await g.until(() => her.at === 'booth', 9), 'and as soon as he has gone she is in');
});

test('whatever cuts somebody off on the way, he gets there', async () => {
  const WAYS = {
    'a wall all round': (g, who) => { const { x, z } = who, w = [box(x - 1.6, x + 1.6, z - 1.7, z - 1.4, 0, 4), box(x - 1.6, x + 1.6, z + 1.4, z + 1.7, 0, 4), box(x - 1.7, x - 1.4, z - 1.6, z + 1.6, 0, 4), box(x + 1.4, x + 1.7, z - 1.6, z + 1.6, 0, 4)]; g.place.world.solids.push(...w); g.place.world.grid = null; return () => { for (const s of w) g.place.world.solids.splice(g.place.world.solids.indexOf(s), 1); g.place.world.grid = null; }; },
    'another walk, again and again': (g, who) => { let n = 0; g.watch = () => { if (++n % 45 === 0) who.walk(who.x, who.z); }; return () => { g.watch = null; }; },
    'nobody remembers where he was going': (g, who) => { g.probe.treks.delete(who); return () => {}; },
    'he does not move at all': (g, who) => { const { x, y, z } = who; g.watch = () => { if (g.time < end && g.probe.treks.has(who)) who.place(x, z, 0, y); }; const end = g.time + 3; return () => { g.watch = null; }; }
  };
  for (const [name, cut] of Object.entries(WAYS)) {
    for (const [who, state, from, to] of [['fani', 'quay', { x: -9.2, z: 1.97 }, 'tolls'], ['fani', 'door', { x: 7.95, z: -39.35 }, 'booth']]) {
      const g = await enter(coast, { mem: copy({ ...state === 'quay' ? M.lit : M.down, ...at('tolls') }) }), { her, P } = g.probe; g.leave(); await g.back(); her.at = state; body(g, who).place(from.x, from.z, 0, 1); g.stand(-1, -33); g.face(P.fani); await g.run(.3);
      const undo = cut(g, body(g, who)); assert.ok(await g.until(() => her.at === to, 75), `${name}: Φανή is still at «${her.at}», ${body(g, who).x.toFixed(1)}, ${body(g, who).z.toFixed(1)}`); undo();
    }
    if (name === 'nobody remembers where he was going') continue;   /* grandma is sent by where the player is: update() of the coast */
    const g = await enter(coast, { mem: copy({ ...M.met, ...at('turnstile') }) }), { granny, P } = g.probe, to = P.granny.pier; granny.place(4, -3, 0, 1); g.stand(-2, 3); g.face(to); g.probe.send(granny, to); await g.run(.2);
    const undo = cut(g, granny); assert.ok(await g.until(() => Math.hypot(granny.x - to.x, granny.z - to.z) < .3, 45), `${name}: grandma is still at ${granny.x.toFixed(1)}, ${granny.z.toFixed(1)}`); undo();
  }
});

test('whoever goes away and comes back, in whatever phase, finds everybody where the goal says', async () => {
  const g = await enter(coast, { mem: copy({ ...M.lit, ...at('light') }) }), { her, fani, P } = g.probe;
  for (const [mem, state, p, secs] of [[M.lit, 'boat', null, 1], [M.lit, 'quay', { x: -9, z: 2 }, 1], [M.last, 'tolls', P.fani, .5], [M.down, 'door', P.fani, .4], [M.down, 'door', P.tollGap, .1], [M.down, 'sill', P.tollDoor, .1], [M.down, 'booth', P.tollSeat, .2]]) for (const how of [undefined, { asleep: true }]) {
    g.leave(); await g.back({ mem: copy({ ...mem, ...at('tolls') }), how, start() { her.at = state; if (p) fani.place(p.x, p.z, 0, 1); } }); await g.run(secs);
    g.leave(); await g.back({ how }); await g.run(.6); assert.ok(['tolls', 'booth'].includes(her.at), `left while she was at «${state}», and now she is at «${her.at}»`); await g.read(); await g.run(2.2);
    if (named(g.goal)) await answers(g, named(g.goal), `left while she was at «${state}»`);
  }
});

test('he may stand on the bridge or at the very edge of the water when he has written the sheet: both come to him, and nobody walks into the sea', async () => {
  for (const [x, z] of [[6.9, -50], [4.4, -49], [-11, -38], [-11, -24]]) {
    const g = await enter(coast, { mem: copy(M.down) }), { granny } = g.probe, P = g.probe.P, low = { granny: 9, fani: 9 }; await arrives(g); g.stand(P.tollPay.x, P.tollPay.z); g.face(P.tollSeat); await g.run(.1); assert.equal(g.offered(), 'fani'); await g.act(); await g.read(); assert.ok(await g.until(() => g.sheet, 6));
    const sheet = g.sheet; sheet.done(); g.stand(x, z); g.watch = () => {   /* it is written, and as it folds he is off already. With the sheet open he does not get so far: test/sheet.test.js */
      for (const id of ['granny', 'fani']) if (g.probe[id]) low[id] = Math.min(low[id], g.probe[id].y); }; await g.run(6); await g.read(); await g.run(5); await g.read(); await g.run(3);
    assert.ok(low.granny > .9 && low.fani > .9, `${x}, ${z}: ${JSON.stringify(low)}`); assert.ok(g.said.some(([who, l]) => who === 'Γιαγιά' && [SHEET.end, SHEET.left, OVER.sheet].includes(l)), JSON.stringify(g.said.slice(-3)));   /* he may wake up, or they go over the bridge together, once the road goes on there */ assert.ok(Math.hypot(granny.x - g.hero.x, granny.z - g.hero.z) < 6, `grandma speaks from ${granny.x.toFixed(1)}, ${granny.z.toFixed(1)}`);
  }
});

/** Memories of players: of this version, one after the other, of somebody who runs ahead, and of older ones, where things came in another order. */
const PLAYERS = {
  ...M, ran: { ...M.square, turn: 'later' }, noted: { ...M.square, noted: true }, through: { ...M.heard, hands: 3 }, half: { ...M.pier, hands: 4, rails: { 'locked b': true } }, own: { ...M.words, walked: 3, empty: true }, named: { ...M.words, walked: 5 },
  asked: { ...M.heard, met: true, hailed: true }, 'the bridge first': { ...M.square, turn: 'later', wish: true, told: true, bridge: true }, 'the bridge and the sheet first': { ...M.square, turn: 'later', wish: true, told: true, bridge: true, sheet: true },
  /* older versions: the lighthouse without the lesson, and before Αργύρης asked anybody whether he can read a drawing */
  'called before the lesson': { ...M.met, called: true }, 'the lighthouse before the lesson': { ...M.met, called: true, lamp: true }, 'the tolls before the lesson': { ...M.heard, called: true, lamp: true, wish: true, told: true }, 'the sheet before the lesson': { seen: true, met: true, pier: true, hands: 4, rails, called: true, lamp: true, wish: true, told: true, bridge: true }, 'before there was a hill': { seen: true, met: true, pier: true, hands: 4, rails, letters: true, walked: 6 }
};
test('in every memory a player can have, at every station, whoever the goal names is there and answers, and then there is something else to do', async () => {
  let g = null, found = new Map(), all = Object.entries(PLAYERS).flatMap(([name, mem]) => [...['hill', 'square', 'before there was a hill'].includes(name) ? [null] : [], 'turnstile', 'light', 'tolls'].map(a => ({ name, mem: { ...mem, at: undefined, ...a && at(a) }, a })));
  all = all.sort((a, b) => !!a.mem.sheet - !!b.mem.sheet || !!a.mem.lamp - !!b.mem.lamp);   /* whoever has gone for good from a place does not come back into it */
  for (const { name, mem, a } of all) {
    if (g) g.leave(); if (!g || !mem.sheet && !g.probe.fani || !mem.lamp && !g.probe.argyris) g = await enter(coast, { mem: copy(mem) }); else await g.back({ mem: copy(mem) });
    await arrives(g);
    const id = named(g.goal), was = g.goal?.text, what = `${name}, at ${a ?? 'the start'}`; if (!id) continue; found.set(was, (found.get(was) ?? 0) + 1);
    assert.ok(body(g, id), `${what}: the goal says «${was}», and ${id} is not there any more`);
    if (/περιμένει η γιαγιά/.test(was)) continue;   /* it is the square that he goes to */
    await answers(g, id, what);
    /* He is sent to somebody who has something for him: after what they say the goal is another. */
    for (let i = 0; i < 4 && g.goal?.text === was && !g.sheet; i++) { beside(g, id); await g.run(.1); if (g.offered() === id) await g.act(); g.answer(1); await g.read(); await g.until(() => g.goal?.text !== was || g.sheet, 2.6); }
    assert.ok(g.goal?.text !== was || g.sheet, `${what}: «${was}», he has talked to ${id} four times, and it still says so. ${JSON.stringify(g.said.slice(-3))}`);
  }
  for (const t of ['Μίλα στη γιαγιά σου, που είναι κάτω από το πεύκο', 'Μίλα στη γιαγιά, στην πλατεία', 'Ρώτα τη γιαγιά πώς πάμε στον πύργο', 'Ρώτα τη γιαγιά πώς πάμε στον φάρο', 'Μίλα στον Αργύρη, στην πόρτα του φάρου', 'Μίλα στη Φανή, στα διόδια', 'Πάρε το χαρτί που σου δίνει η Φανή']) assert.ok(found.get(t), `nobody was told «${t}»: ${[...found.keys()].join(' | ')}`);
});

test('in the yard and in the class it is the same', async () => {
  const yard = await import('../src/world/spots.js'), room = await import('../src/courses/k25/class/index.js'), { places, last } = await walked(), met = o => ({ met: { places: copy(places), saved: { argyris: 1, arrow: 1 }, ...o } });   /* he has walked as far as the road goes */
  /** Beside a spot, turned to it. */
  const to = (g, id) => { const s = g.place.spots.find(s => s.id === id), { x, z } = s.who ?? s; for (const [dx, dz] of [[0, 1], [1, 0], [-1, 0], [0, -1]]) { g.stand(x + dx * 1.1, z + dz * 1.1); g.face({ x, z }); if (g.offered() === id) return true; } return false; };
  for (const [name, mem, bag, goal] of [['the first time', {}, false, 'Μίλα στη γιαγιά σου, που σε περιμένει δίπλα στα δέντρα'], ['she holds it out', { told: true }, false, 'Πάρε την τσάντα σου από τη γιαγιά']]) {
    const g = await enter(yard, { name: 'yard', course: 'campus', mem, bag, from: null }); await g.run(1.4); assert.equal(g.goal?.text, goal, name);
    assert.ok(to(g, 'granny'), `${name}: E beside her is ${g.offered()}`); await g.act(); await g.read(); await g.run(3); assert.notEqual(g.goal?.text, goal, `${name}: he has talked to her, and it still says so`);
  }
  const g = await enter(room, { name: 'k25', mem: { slept: true, back: true }, ...met() }); await g.run(1.5); assert.equal(g.goal?.text, 'Μίλα σε όσους ξύπνησαν');
  for (const id of ['argyris', 'arrow']) { assert.equal(g.goal?.text, 'Μίλα σε όσους ξύπνησαν'); assert.ok(to(g, `seat-${id}`), `beside ${id} E is ${g.offered()}`); await g.act(); assert.ok(g.mem.met[id]); assert.equal(g.goal, null); await g.read(); assert.ok(g.mem.met[id]); await g.run(1.5); }
  assert.equal(g.goal?.text, 'Η ιστορία φτάνει ως εδώ για την ώρα, και μπορείς να τριγυρίσεις όσο θες');
  /* and whoever has just woken up there, at his desk */
  g.leave(); await g.back({ from: last, mem: { slept: true, back: true }, ...met() }); await g.run(4); assert.match(g.goal.text, /μίλα σε όσους ξύπνησαν/); assert.ok(to(g, 'seat-argyris'));
});

/* Ρολογάδες. The baker answers even in mid-stride. Being held changes where she is, and says changes only her answer. */
const town = await import('../src/courses/k25/town/index.js');
const { LINES, PLATE } = await import('../src/courses/k25/town/lines.js');
test('the painter and the baker can always answer, even with their watches stopped', async () => {
  const shared = {}, g = await enter(town, { name: 'k25/town', shared }), { pop } = g.probe;
  const ask = async (q, expected) => {
    const { x, y, z } = q.p;
    g.stand(x - (q.id === 'master' ? .5 : 0), z + (q.id === 'master' ? 1.94 : .97), Math.PI, y);
    g.face(q.p); await g.run(.07);
    assert.equal(g.offered(), q.id);
    const n = g.said.length;
    await g.act(); await g.run(.07); assert.equal(g.said[n][1], expected[0]);
    await g.read(); await g.run(1.2);   /* for a second nobody begins anew: the E that closed the last line is often pressed once too often */
    assert.deepEqual(g.said.slice(n).map(([, line]) => line), expected);
  };
  for (const id of ['master', 'baker']) {
    const q = pop.all.find(a => a.id === id);
    for (const [plate, answer] of [[undefined, LINES.master], [1, PLATE.first.map(p => p[1])], [1, [PLATE.again]], [2, [PLATE.back]], [3, LINES.master]]) {
      shared.plate = plate; await ask(q, id === 'master' ? answer : LINES.baker);
    }
    const at = { ...q.p, x: q.p.x - 1.1, pose: 'think' }, time = q.time;
    pop.hold(id, () => at); g.stand(at.x, at.z + 2.5, Math.PI, at.y); await g.run(.1);
    await ask(q, LINES[id]); assert.equal(q.time, time); assert.equal(q.p.pose, 'think');
    pop.says(id, () => LINES[id][1]); await ask(q, [LINES[id][1]]);
    pop.says(id, null); await ask(q, LINES[id]);
    pop.hold(id, null); await g.run(.1);
    assert.equal(q.p.pose, 'walk'); assert.ok(q.p.x > at.x && q.p.x - at.x < .3);
    await g.run(1); assert.ok(q.time > time);
  }
  g.leave();
});

test('the baker replies at once between trays, by the drawing and while her clock works', async () => {
  const { BIRD } = await import('../src/courses/k25/town/lines.js');
  const g = await enter(town, { name: 'k25/town', mem: { baker: 2, called: 0 }, met: { places: { 'k25/coast': { bridge: true } } } });
  const { pop, bird } = g.probe;
  const ask = async lines => {
    const n = g.said.length;
    await g.run(1.1);   /* for a second after the last word nobody begins anew (PAUSE in town/index.js) */
    g.stand(7.23, 20.86, Math.PI, 3); await g.run(.1); g.face(pop.actors.baker);
    assert.equal(g.offered(), 'baker'); await g.act(); assert.equal(g.said[n][1], lines[0]);
    await g.read(); assert.deepEqual(g.said.slice(n).map(([, text]) => text), lines);
  };
  pop.hold('baker', () => ({ x: 7.23, y: 3, z: 19.86, yaw: 0, pose: 'hold' }));
  for (const i of [0, 3, 5]) { g.mem.called = i; await ask([i === 5 ? BIRD.drawing : BIRD.baking]); }
  pop.hold('baker', null);
  g.mem.sings = true; bird.D.lamp('p0');
  assert.ok(await g.until(() => pop.actors.baker.z > 19.54, 8)); await ask(BIRD.warm);
  g.mem.took = true; pop.hold('baker', () => ({ x: 7.23, y: 3, z: 19.86, yaw: 0, pose: 'hold' }));
  await ask(['Ο κούκος βγαίνει πάλι σε κάθε ταψί.', BIRD.warm[1]]);
  g.leave();
});

/* Leave at the first sign of success, before the answer is read out. */
test('the pier remembers the word and lets him walk another after the lesson', async () => {
  const g = await enter(coast, { mem: { ...M.words, walked: 1, ...at('turnstile') } }), T = g.probe.F.turnstile;
  const step = async o => { const p = T.where(o); await g.go(p.x, p.z, { near: .16 }); await g.run(.25); };
  const b = async () => { await step({ state: 'locked' }); await settle(g); await step({ plate: ['locked', 'b'] }); await step({ state: 'open' }); };
  await b(); beside(g, 'granny'); await g.act(); await settle(g); assert.equal(g.said.at(-1)[1], 'Τώρα ανέβα στο βέλος a.');
  await step({ plate: ['open', 'a'] }); await step({ state: 'locked' }); assert.equal(g.mem.walked, 3);
  g.leave(); await g.back({ mem: { ...M.words, walked: 3, empty: true, ...at('turnstile') } });
  await b(); g.panel.querySelector('button').click(); assert.equal(g.mem.walked, 6); assert.ok(g.mem.hung.b);
  g.leave(); await g.back({ mem: { ...M.learnt, ...at('turnstile') } });
  await step({ state: 'open' }); assert.equal(g.offered(), 'drawing'); await g.act(); await settle(g);
  await b(); assert.equal(T.reading.word, 'b'); g.panel.querySelector('button').click(); assert.ok(T.reading.over); assert.ok(!g.mem.hung);
  await step({ state: 'locked' }); assert.equal(T.reading.word, ''); const [end, wipe] = g.panel.querySelectorAll('button');
  end.click(); assert.ok(T.reading.over); wipe.click(); assert.ok(!T.reading.over);
  g.stand(4, 0); await g.run(.2); assert.ok(!T.reading); g.leave();
  await g.back({ mem: { ...M.four, rails: {}, ...at('turnstile') } });
  g.place.spots.find(s => s.id === 'slot').do(); assert.ok(!g.mem.rails['locked b']); await g.run(1.5); assert.ok(g.mem.rails['locked b']); g.leave();
});

test('the lighthouse keeps a lifted end and a repair, and the telescope sees the lamp now', async () => {
  const g = await enter(coast, { mem: { ...M.called, ...at('light') } }), L = g.probe.F.light;
  const use = async id => { const p = g.place.spots.find(s => s.id === id); g.stand(p.x + .8, p.z); g.face(p); await g.run(.1); assert.equal(g.offered(), id); await g.act(); };
  const p = L.where({ state: 'low' }); g.stand(p.x, p.z); await g.run(1); await settle(g);
  L.take('low', 'a'); L.drop(); assert.equal(g.mem.light.text, L.text());
  g.leave(); await g.back({ mem: { ...M.called, light: text({ moves: [['low', 'a', 'off']] }), ...at('light') } }); await use('up'); assert.ok(!g.mem.light.text);
  g.leave(); await g.back({ mem: { ...M.called, ...at('light') } }); const woke = []; g.game.rescue = id => woke.push(id);
  await use('up'); assert.ok(!g.mem.lamp); await g.run(3); assert.ok(g.mem.lamp); assert.deepEqual(woke, ['argyris']);
  await g.until(() => g.talking); await g.act(); await g.until(() => g.talking?.text === SAID.shines); assert.deepEqual(woke, ['argyris']);
  await g.read(); assert.deepEqual(woke, ['argyris']);
  g.leave(); await g.back({ mem: { ...M.lit, ...at('light') } });
  for (let i = 0; i < 2; i++) { await use('down'); await g.run(3); }
  assert.equal(L.lit, 'off'); await use('telescope'); await g.until(() => g.talking); assert.ok(g.said.some(([, t]) => t === 'Ο φάρος του χωριού. Τώρα είναι σβηστός.')); g.leave();
});

test('a payment survives the walk across the drawing and a return to the village', async () => {
  const g = await enter(coast, { mem: { ...M.last, ...toll(TOLLS.finals), tried: { alarm: true } } });
  g.stand(9.42, -40.09, Math.PI); await g.run(5); await settle(g); await g.act(); await g.run(2);
  assert.ok(g.probe.tolls.up); await g.go(0, -38); await g.go(-.9, -44, { near: .2 }); await g.run(2); assert.ok(!g.mem.tried?.pass);
  g.leave(); await g.back(); await g.run(5); await settle(g); assert.equal(g.probe.tolls.done, 'b'); assert.ok(g.probe.tolls.up);
  g.stand(5.9, -41); await g.run(.1); g.stand(5.9, -43); await g.run(.1); assert.ok(g.mem.tried.pass);
  g.leave(); await g.back(); assert.ok(g.mem.bridge); assert.equal(g.probe.tolls.lit, 'open'); g.leave();
});

test('if he leaves while granny congratulates him, only the story page is left', async () => {
  const yard = await import('../src/world/spots.js'), met = { awards: { sunset: 1, passed: 1 }, places: { k25: { answered: true } } };
  const g = await enter(yard, { name: 'yard', course: 'campus', mem: { scarf: true }, met });
  const talk = async () => { g.stand(-.44, 5.14, Math.PI); await g.run(1.2); await g.act(); };
  await talk(); await g.until(() => g.talking); await g.act(); assert.ok(await g.until(() => g.talking?.text.includes('Πέρασες'), 3));
  g.leave(); await g.back(); const n = g.said.length; await talk(); await g.read(); assert.ok(g.panel); assert.equal(g.said.length, n); g.leave();
});

test('standing on > as the last explanation ends starts a free word', async () => {
  const g = await enter(coast, { mem: { ...M.words, walked: 5, empty: true, ...at('turnstile') } }), T = g.probe.F.turnstile;
  const go = async o => { const p = T.where(o); await g.go(p.x, p.z, { near: .16 }); await g.run(.3); };
  await go({ state: 'locked' }); await settle(g); await go({ plate: ['locked', 'b'] }); await go({ state: 'open' });
  assert.equal(T.reading?.word, 'b'); assert.ok(g.panel); g.leave();
});

test('the last siren bars a second duck and the bridge stays down without replaying the film', async () => {
  const g = await enter(coast, { mem: { ...M.down, bridge: false, tried: { pass: true } } });
  g.stand(5.9, -41.4, Math.PI); await settle(g); await g.act(); await g.run(.95); g.face(g.probe.P.tollBar);
  assert.ok(g.probe.tolls.rings); assert.notEqual(g.offered(), 'under');
  await g.run(.75); assert.ok(g.probe.tolls.rings); assert.doesNotMatch(g.goal?.text ?? '', /γέφυρα κατεβαίνει/);
  g.leave(); await g.back(); await g.run(12); await g.read();
  assert.ok(g.mem.bridge); assert.notEqual(g.probe.film, 'bridge');
  for (const l of [TOLL.works, ...TOLL.after]) assert.ok(!g.said.some(s => s[1] === l));
  g.leave();
});

test('walking away with the answer in ink is folding the sheet', async () => {
  const g = await enter(coast, { mem: copy(M.down) }); await settle(g); beside(g, 'fani'); await g.act(); await g.read();
  assert.ok(await g.until(() => g.sheet)); g.sheet.written(); g.stand(11.5, -33);
  for (let i = 0; i < 6; i++) { await g.run(2); await g.read(); }
  assert.ok(g.mem.sheet); assert.ok(!g.said.some(l => l[1] === SHEET.kept)); assert.ok(g.said.some(l => l[1] === SHEET.after[0])); g.leave();
});
