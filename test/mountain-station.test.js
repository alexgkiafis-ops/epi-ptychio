/* The yard of the station (src/courses/k25/mountain/station.js), played in the real place and without a picture (test/kit/place.js): the real pigeon walks the stack machine, and the derrick, the wagonette, grandma and
   the driver do what they do in the game. The way as the script has it, every mistake of its table, and whoever does things early, twice, in the middle or not at all, goes away and comes back.
   In the browser the same is played by tools/play/mountain/station.mjs. */
import assert from 'node:assert/strict';
import { registerHooks } from 'node:module';
import test from 'node:test';
import { Group } from 'three';
import { enter } from './kit/place.js';

/* index.js finds its stations with Vite. Here they are named one by one. */
registerHooks({ load(url, context, next) {
  const r = next(url, context); if (!url.endsWith('/k25/mountain/index.js')) return r;
  return { ...r, source: String(r.source).replace(/import\.meta\.glob\(\[(.*?)\], \{ eager: true \}\)/, (_, list) => `{ ${list.split(', ').map(f => `${f}: await import(${f})`).join(', ')} }`) };
} });
const { createPlace } = await import('../src/courses/k25/mountain/index.js'), { PILE: T, GOALS, IDLE } = await import('../src/courses/k25/mountain/lines.js'), { before, turn } = await import('../src/courses/k25/mountain/play.js');

/* ---------- The place, and what the game is asked for ---------- */
const nothing = () => {}, signs = [], asked = { won: [], lost: [], notes: [], panel: null, head: null };
const writing = o => { const w = { mesh: new Group(), text: o.text ?? '', shown: true, remove: nothing, draw: nothing, tint: nothing, fade: nothing, show(yes = true) { w.shown = !!yes; return w; }, set(t) { w.text = t; return w; } }; signs.push(w); return w; };
const place = { createPlace(game) {
  Object.assign(game, { writing, won: (skills, o) => asked.won.push([skills, o]), lost: (skills, o) => asked.lost.push([skills, o]), note: id => asked.notes.push(id), panel: e => { asked.panel = e; } });
  Object.defineProperty(game.hero, 'carrying', { get: () => asked.head }); game.hero.carry = o => { const was = asked.head; asked.head = o ?? null; return was; };
  return createPlace(game);
} };
const warn = console.warn; console.warn = (...a) => { if (!/A goat of/.test(a[0])) warn(...a); };
const g = await enter(place, { name: 'k25/mountain', mem: { met: true } }), { probe, hero } = g, { room, WHO, S: { pile: S } } = probe, { M } = S.probe, N = T.wrong;

const text = l => Array.isArray(l) ? l[1] : l, said = () => g.said.map(l => l[1]), word = () => M.reading?.word ?? null, lie = () => [room.sacks.wagon, room.pile.items.length, room.sacks.cart], answer = () => signs.filter(s => s.shown && ['ΝΑΙ', 'ΟΧΙ'].includes(s.text)).map(s => s.text)[0] ?? null;
/** He comes in with this memory. */
async function begins(mem, at = null) {
  for (let i = 0; i < 2; i++) { g.leave(); Object.assign(asked, { won: [], lost: [], notes: [], panel: null, head: null }); await g.back({ from: 'k25', mem: structuredClone(mem) }); }   /* twice: where he comes in follows from the memory he had before */
  if (at) { g.stand(at.x, at.z); WHO.granny.place(at.x + 1.4, at.z, 0, 0); } await g.run(.2);
}
/** He goes away and comes back. What is remembered went through a file. */
async function again() { const mem = JSON.parse(JSON.stringify(g.mem)); hero.place(hero.x, hero.z); g.leave(); await g.run(.5); await g.back({ from: 'k25', mem }); await g.run(.2); }
const stands = () => g.until(() => M.reading && !M.reading.led && !M.reading.pressed, 4), rests = async () => { let done = false; S.probe.moves.then(() => { done = true; }); await g.until(() => done, 20); };
/** He walks over this arrow: 0 is a, 1 the first b, 2 every other. more: as fast as he can, and nothing is awaited. */
async function takes(arrow, more = false) { const p = M.where({ arrow }); await g.go(p.x, p.z, { near: .4, secs: 6 }); await stands(); await g.run(.1); if (!more) { await rests(); await g.run(.1); } return word(); }
/** Until nothing is said, shown or on its way any more. */
async function settles() { for (let i = 0; i < 90; i++) { await g.read(); if (!probe.busy && !probe.talking && !S.thinks) return; await g.run(.2); } assert.fail(`still busy: ${said().slice(-2).join(' | ')}`); }
/** In every frame there is a goal that says what, what for and why (but for the few seconds of a film), and whoever speaks is near him, or the picture shows what he speaks of. */
let without = 0;
g.watch = () => {
  const { goal } = g, a = WHO[probe.speaker]; without = goal || probe.doing?.film ? 0 : without + 1; assert.ok(without < 3 && (!goal || goal.text && goal.want && goal.why), `${JSON.stringify(goal)} after «${said().at(-1)}»`);
  if (a && g.talking && !probe.shown) assert.ok(Math.hypot(a.x - hero.x, a.z - hero.z) < 11, `${probe.speaker} speaks from ${Math.hypot(a.x - hero.x, a.z - hero.z).toFixed(1)} m: ${g.talking.text}`);
};
const button = () => asked.panel?.querySelectorAll?.('button').find(b => b.dataset.key === 'KeyT') ?? null, marked = arrow => { const p = M.where({ arrow }), { at } = g.goal; return !!at && Math.hypot(at.x - p.x, at.z - p.z) < .01; };
const DRAWING = { x: 49.2, z: 12.6 }, GATE = { x: 44.8, z: .6 };

test('the way as the script has it: three down, two loaded, ΟΧΙ, the last one, ΝΑΙ, the letter', async () => {
  await begins({ met: true }, { x: 52, z: .4 }); assert.equal(g.goal.text, GOALS.pile.out.text); assert.deepEqual(lie(), [3, 0, 4]); assert.equal(room.cart.at, 'gate');
  await g.go(GATE.x, GATE.z); await g.until(() => probe.speaker === 'driver', 8); assert.ok(Math.hypot(WHO.driver.x - hero.x, WHO.driver.z - hero.z) < 4.6, 'who speaks stands beside him'); await settles();
  assert.deepEqual(said(), T.gate.map(text)); assert.ok(g.mem.blocked); await g.run(2.2); assert.equal(g.goal.text, GOALS.pile.plan.text);
  await takes(0); await settles(); assert.deepEqual(said().slice(3), [...T.hello, ...T.first]); assert.equal(word(), 'a'); assert.deepEqual(lie(), [2, 1, 4]); assert.equal(g.mem.sacks, 1); assert.equal(g.goal.text, GOALS.pile.down(2).text);
  await takes(0); await takes(0); await settles(); assert.equal(said().at(-1), T.three); assert.deepEqual(lie(), [0, 3, 4]); await g.run(2); assert.equal(g.goal.text, GOALS.pile.fool.text);
  assert.equal(await takes(1), 'aaab'); await settles(); assert.deepEqual(said().slice(-2), T.loaded); assert.deepEqual(lie(), [0, 2, 5]);
  assert.equal(await takes(2), 'aaabb'); M.end(); await settles(); assert.equal(answer(), 'ΟΧΙ'); assert.equal(said().at(-1), T.found); assert.ok(g.mem.fooled); assert.equal(room.cart.at, 'gate'); await g.run(2.2); assert.equal(g.goal.text, GOALS.pile.rest.text);
  assert.equal(await takes(2), 'aaabbb'); assert.equal(answer(), null, 'the board asks again'); assert.deepEqual(lie(), [0, 0, 7]);
  M.end(); assert.ok(g.mem.cart, 'written down the moment it is said'); assert.equal(answer(), 'ΝΑΙ'); const n = said().length; await settles();
  assert.deepEqual(said().slice(n), [...T.done, T.letter]); assert.equal(room.cart.at, 'edge'); assert.ok(!room.gate.shut); assert.ok(Math.hypot(WHO.driver.x - hero.x, WHO.driver.z - hero.z) < 3.2, 'the driver stands before him');
  await g.run(.3); assert.ok(asked.head, 'he has the letter'); assert.ok(!WHO.driver.model.hold.children.length, 'and the driver has not'); assert.equal(turn(g.mem), 'ground');
  assert.deepEqual(asked.won, [[['run-stack-machine'], { spot: 'pile', hard: 1 }]]); assert.deepEqual(asked.lost, []); assert.deepEqual(asked.notes, ['run-stack-machine']);
  await again(); await g.run(.5); assert.ok(asked.head, 'whoever comes back has it still'); assert.equal(room.cart.at, 'edge'); assert.equal(answer(), 'ΝΑΙ'); await g.read(); assert.ok(!said().includes(T.letter), 'and is not given it twice');
  g.mem.letter = true; await g.run(.2); assert.equal(asked.head, null, 'until Δέσπω has read it');
});

test('every mistake of the table: nothing is read, nothing moves, and grandma says why', async () => {
  const wrong = async (arrow, line, lost) => { const was = [word(), ...lie()], n = said().length, l = asked.lost.length; const p = M.where({ arrow }); await g.go(p.x, p.z, { near: .4, secs: 3 }); await g.until(() => said().length > n, 3); assert.equal(said().at(-1), line); assert.deepEqual([word(), ...lie()], was); assert.equal(asked.lost.length - l, lost); await settles(); await stands(); };
  await begins({ met: true, blocked: true, sacks: 1 }, DRAWING); await wrong(1, N.early, 0);
  await begins({ met: true, blocked: true, sacks: 3 }, DRAWING); await wrong(0, N.fourth, 0);
  M.end(); await settles(); assert.equal(said().at(-1), N.none); assert.equal(answer(), 'ΟΧΙ'); assert.ok(!g.mem.fooled); assert.equal(asked.lost.length, 1);
  await takes(1); await settles(); await wrong(0, N.back, 1); await wrong(0, N.back, 0);
  await takes(2); await takes(2); await wrong(2, N.emptyPile, 1); assert.deepEqual(lie(), [0, 0, 7]);
  M.end(); const n = said().length; await settles(); assert.deepEqual(said().slice(n), [N.allAtOnce, ...T.done, T.letter], 'he was never told ΟΧΙ with a sack left'); assert.ok(g.mem.fooled); assert.equal(asked.won[0][1].hard, .5);
});

test('the arrow of the goal stands over what is next, the button is there from the third sack on, and it asks once for every word', async () => {
  await begins({ met: true, blocked: true }, { x: 49.2, z: 10.2 }); await settles(); await g.run(2.2); assert.equal(g.goal.text, GOALS.pile.down(1).text); assert.ok(marked(0)); assert.equal(button(), null);
  await begins({ met: true, blocked: true, sacks: 2 }, { x: 49.2, z: 10.2 }); assert.ok(marked(0)); await takes(0); await settles(); await g.run(2); assert.ok(marked(1)); assert.ok(button() && !button().disabled);
  await takes(1); await settles(); assert.ok(marked(2)); await takes(2); await g.run(.4); assert.equal(g.goal.at, null, 'the button is next'); assert.ok(button().style.borderColor); S.talk.granny(); await g.run(.2); assert.equal(said().at(-1), T.three); await settles();
  button().click(); await g.run(.3); assert.equal(answer(), 'ΟΧΙ'); assert.ok(button().disabled, 'the same word gets the same answer'); await settles(); assert.ok(marked(2)); await takes(2); assert.ok(!button().disabled); assert.equal(g.goal.at, null); S.talk.granny(); await g.run(.2); assert.equal(said().at(-1), N.emptyPile); await settles();
  /* He goes to the other circle without an arrow, and up the wrong one there: the right one blinks. */
  await begins({ met: true, blocked: true, sacks: 3 }, DRAWING); await takes(0).catch(() => {}); await settles(); const n = said().length; g.stand(52.5, 6.4); await g.run(.2); const p = M.where({ arrow: 2 }); g.stand(p.x, p.z); await g.run(1.6); assert.equal(word(), 'aaa'); assert.equal(said().length, n, 'nobody says anything'); assert.equal(await takes(1), 'aaab');
});

test('whoever steps on the drawing first hears there what the wagonette waits for, and so does whoever pushes against it or asks the driver', async () => {
  await begins({ met: true }, { x: 49.2, z: 14 }); await g.go(49.2, 9.6); await settles(); await g.until(() => probe.talking, 6); await settles(); assert.ok(g.mem.blocked); assert.deepEqual(said(), [...T.gate.slice(1).map(text), ...T.hello]);
  await begins({ met: true }, { x: 44.6, z: -.2 }); g.place.on.insist({ barrier: 'gate' }); g.place.on.insist({ barrier: 'gate' }); await settles(); assert.deepEqual(said(), T.gate.map(text), 'once, however often he pushes');
  g.place.on.insist({ barrier: 'gate' }); await settles(); assert.equal(said().at(-1), text(T.gate[0]));
  await begins({ met: true }, { x: 55, z: -.4 }); S.talk.driver(); await settles(); assert.deepEqual(said(), T.gate.slice(1).map(text)); assert.ok(g.mem.blocked);
});

test('nobody who runs ahead is told what is over: he never presses E, and there is one line for where he is', async () => {
  await begins({ met: true, blocked: true }, DRAWING);
  for (const a of [0, 0, 0, 1, 2]) await takes(a, true); assert.equal(word(), 'aaabb'); M.end(); await g.run(.5);
  const n = said().length; await settles(); const late = said().slice(n); assert.deepEqual(late, [T.found], late.join(' | ')); assert.deepEqual(lie(), [0, 1, 6]);
  await takes(2, true); M.end(); await settles(); assert.deepEqual(said().slice(-3), [...T.done, T.letter]); assert.deepEqual(lie(), [0, 0, 7]);
});

test('whoever goes away finds it as he left it, after every letter, and may load the sacks once more', async () => {
  for (const w of ['', 'a', 'aa', 'aaa', 'aaab', 'aaabb', 'aaabbb']) {
    const a = [...w].filter(c => c === 'a').length, b = w.length - a; await begins({ met: true, blocked: true, sacks: a, hoist: { n: w.length, text: w }, ...b > 1 && { fooled: true } }, DRAWING);
    await again(); assert.equal(word(), w); assert.deepEqual(lie(), [3 - a, a - b, 4 + b], w); assert.equal(!!g.place.begun(), b > 0, `${w}: is there something to begin again`);
    if (b) { g.place.restart(); await g.run(.2); assert.equal(word(), 'aaa'); assert.deepEqual(lie(), [0, 3, 4]); assert.equal(await takes(1), 'aaab'); }
  }
  for (const [n, w] of [[1, ''], [2, 'a'], [4, 'aaa'], [5, 'aaabb']]) { await begins(before('pile', n), DRAWING); assert.equal(word(), w, 'a memory without his word'); }
  for (const text of ['aaabbbb', 'ba', 'aab', 'x']) { await begins({ met: true, blocked: true, sacks: 3, hoist: { n: 9, text } }, DRAWING); assert.equal(word(), 'aaa', `${text} is no word of his`); }
});

test('he may run off while the wagonette leaves: the driver comes after him, and whoever closes the page has it all the same', async () => {
  await begins({ met: true, blocked: true, sacks: 3, fooled: true, hoist: { n: 6, text: 'aaabbb' } }, { x: 52.5, z: 6.4 }); M.end(); await g.run(.4); assert.ok(g.mem.cart);
  const { x } = hero; await g.push(-1, .55, 1.6); assert.ok(x - hero.x > 4, 'he walks'); await settles(); assert.ok(Math.hypot(WHO.driver.x - hero.x, WHO.driver.z - hero.z) < 4, 'and the driver has come'); await g.run(.2); assert.ok(asked.head); await g.run(1); assert.ok(probe.WHO.driver.x);
  await begins({ met: true, blocked: true, sacks: 3, fooled: true, hoist: { n: 6, text: 'aaabbb' } }, { x: 52.5, z: 6.4 }); M.end(); await g.run(1.5); await again(); await g.run(.3); assert.equal(room.cart.at, 'edge'); assert.ok(asked.head); assert.ok(!probe.busy); assert.equal(turn(g.mem), 'ground');
});
