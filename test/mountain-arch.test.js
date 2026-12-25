/* The bridge as he builds it (src/courses/k25/mountain/arch.js): the ground of Δέσπω, the board of the crane, the walk over it. First what there is to know without a picture, and then the three stations themselves on the
   true place, with the true board and the true crane, and nobody to look at them: the frame of index.js is played by place() below. Every row of the tables of the script is built once, whatever he does early, twice, in
   the middle or not at all leads on, and whoever leaves finds what he had. How it looks and feels: tools/play/mountain/arch.mjs. */
import assert from 'node:assert/strict';
import { test } from 'node:test';
const blank = () => { const c = { width: 1, height: 1, style: {}, dataset: {}, classList: { add() {}, remove() {}, toggle() {} }, setAttribute() {}, append() {}, appendChild: x => x, insertBefore: x => x, querySelectorAll: () => [], replaceChildren() {} }, g = new Proxy({}, { get: (o, k) => k === 'getImageData' ? (x, y, w, h) => ({ data: new Uint8ClampedArray(w * h * 4) }) : k === 'measureText' ? () => ({ width: 9 }) : k === 'canvas' ? c : () => g, set: () => true }); c.getContext = () => g; c.firstChild = c.lastChild = { classList: c.classList, style: {}, replaceChildren() {}, innerHTML: '' }; return c; };
globalThis.document ??= { createElement: blank }; globalThis.matchMedia ??= () => ({ matches: false, addEventListener() {} }); globalThis.innerWidth ??= 1280; globalThis.innerHeight ??= 720;
const { MATES, asked, createCrane, createCrossing, createGround, rewrites, teaches, undone } = await import('../src/courses/k25/mountain/arch.js'), { createRoom } = await import('../src/courses/k25/mountain/room.js');
const L = await import('../src/courses/k25/mountain/lines.js'), { judge } = await import('../src/courses/k25/mountain/check.js');
const { BUILT, RIGHT, STAGE, STEPS, WORD, before, board, despo, stands, turn } = await import('../src/courses/k25/mountain/play.js');

const rules = text => text.split(' ').map(t => t.split('→')).map(([sign, body]) => ({ sign, body: body === '' ? null : body === 'ε' ? [] : [...body] }));
/** A board of this step on which the open lines say this, one after the other: 'aSb ε'. '·': nothing yet. */
const boardOf = (step, text, was = step ? RIGHT[step - 1] : '') => { const b = board(step, was), open = b.lines.filter(l => l.open), full = step === 2 ? board(2, `S → XY\n${undone(2, RIGHT[2])}`) : b, list = step === 2 ? full.lines.filter(l => l.open) : open; text.split(' ').forEach((t, i) => { if (list[i]) list[i].body = t === '·' ? null : t === 'ε' ? [] : [...t]; }); return step === 2 ? full.lines : b.lines; };

test('which line wants him, and in which words he is asked for it', () => {
  const ask = (step, text, o) => { const lines = boardOf(step, text), { asks, line } = asked(STAGE[step], lines, o); return [asks, line === null ? null : lines[line].left, line]; };
  assert.deepEqual(ask(0, '· ·'), ['rule', 'S', 0]); assert.deepEqual(ask(0, 'aSb ·'), ['end', 'S', 1]); assert.deepEqual(ask(0, 'ε ·'), ['rule', 'S', 1], 'the end is there, the rule is missing'); assert.deepEqual(ask(0, '· aSb'), ['end', 'S', 0]); assert.deepEqual(ask(0, 'aSb ε'), [null, null, null]);
  assert.deepEqual(ask(0, 'aS ε', { bad: 0 }), ['rule', 'S', 0]); assert.deepEqual(ask(0, 'aSb aS', { bad: 1 }), ['end', 'S', 1]); assert.deepEqual(ask(0, 'aSb ·', { pen: 0 }), ['rule', 'S', 0], 'the line he writes');
  assert.deepEqual(ask(1, 'ε · ·'), ['rule', 'S', 1], 'S → ε has to become S → D first'); assert.deepEqual(ask(1, 'D · ·'), ['end', 'D', 2]); assert.deepEqual(ask(1, 'D dD ·'), ['end', 'D', 3]); assert.deepEqual(ask(1, 'D dD ε'), [null, null, null]); assert.deepEqual(ask(1, 'ε dD ε', { pen: 3 }), ['end', 'D', 3]); assert.deepEqual(ask(1, 'dS D ε', { bad: 1 }), ['rule', 'S', 1]);
  assert.deepEqual(asked('pieces', board(2, RIGHT[1]).lines), { asks: 'rule', line: 0 }); assert.deepEqual(ask(2, 'XY · ·'), ['end', 'Y', 5]); assert.deepEqual(ask(2, 'YX bYc ε', { bad: 0 }), ['rule', 'S', 0]); assert.deepEqual(ask(2, 'XY bYc ε'), [null, null, null]);
});

test('grandma helps from the second time on, with what is wrong, and then with all of it', () => {
  const say = (step, text, n) => { const list = boardOf(step, text), r = list.map(l => ({ sign: l.left, body: l.body })), stage = STAGE[step], help = L.CRANE[stage].help; return Object.entries(help).find(([, t]) => t === teaches(stage, help, judge(r, stage), r, n))?.[0] ?? null; };
  assert.deepEqual([1, 2, 3, 4].map(n => say(0, 'aS ε', n)), [null, 'second', 'third', 'third']); assert.equal(say(0, 'aSb ·', 2), 'line', 'the pair is right, the end is missing'); assert.equal(say(1, 'ε dD ε', 2), 'line'); assert.equal(say(1, 'D dD ·', 2), 'second'); assert.equal(say(2, 'YX bYc ε', 2), 'line'); assert.equal(say(2, 'XY bY ε', 2), 'second');
});

test('the word on the screen is what the crane has built, step by step, with its boards where stones are missing', () => {
  for (const [step, text] of RIGHT.entries()) {
    const r = rules(text.replaceAll('\n', ' ').replaceAll(' → ', '→')), v = judge(r, STAGE[step]), all = []; let w = [{ c: 'S', space: [0, step > 1 ? 13 : 9] }];
    for (const s of v.steps) { all.push(w.map(x => x.c).join('')); w = rewrites(w, s, r[s.line].body); } all.push(w.map(x => x.c).join('')); assert.equal(all.at(-1), WORD[step]);
    if (!step) assert.deepEqual(all, ['S', 'aSb', 'aaSbb', 'aaaSbbb', 'aaabbb']); if (step === 2) assert.ok(['XY', 'aXbY', 'aaadddbbbY', 'aaadddbbbbYc'].every(x => all.includes(x)), all.join(' '));
  }
});

test('whoever begins a step anew has what he had before it, and nothing else', () => {
  assert.equal(undone(0, 'S → aS\nS → ab'), ''); assert.equal(undone(1, 'S → D\nS → aSb\nD → dd'), 'S → ε\nS → aSb'); assert.equal(undone(1, RIGHT[0]), RIGHT[0]);
  assert.equal(undone(2, RIGHT[2]), 'X → aXb\nX → D\nD → dD\nD → ε'); assert.equal(undone(2, RIGHT[1]), RIGHT[1]);
  for (const [step, text] of [[1, 'S → aSb\nS → dS\nD → d'], [2, 'S → YX\nX → aXb\nX → D\nD → dD\nD → ε\nY → bc']]) assert.deepEqual(board(step, undone(step, text)), board(step, RIGHT[step - 1]));
});

test('every b has its a or its c, from the banks to the middle', () => { const w = WORD[2]; assert.deepEqual(MATES.flat().sort((a, b) => a - b), [...w].flatMap((c, i) => c === 'd' ? [] : [i])); for (const [i, k] of MATES) assert.deepEqual([w[i], w[k]].sort(), i < 9 ? ['a', 'b'] : ['b', 'c']); });

/* ================ The stations, with nobody to look at them ================ */
const DT = 1 / 5, P0 = { x: 37.4, y: 0, z: 1.4 }, room = createRoom({ shared: {}, hero: { ...P0 }, writing: writing, actor: actor });
room.far.tick = () => {};   /* nobody looks at the village */
function writing(o) { return { ...o, mesh: {}, show() {}, draw() {}, set() {}, fade() {}, tint() {}, remove() {} }; }
/** Somebody who goes where he is told, four metres a second. */
function actor(o) {
  const a = { ...o, y: o.y ?? 0, yaw: 0, holds: null, to: null, model: { root: {}, line: {} }, place(x, z, yaw = 0, y = 0) { Object.assign(a, { x, z, yaw, y }); a.to?.done(false); a.to = null; }, walk(x, z) { a.to?.done(false); return new Promise(done => { a.to = { x, z, done }; }); }, carry(thing) { const was = a.holds; a.holds = thing; return was; }, aboard() {}, seat() {}, pose() {}, look() {}, face() {}, spot: s => ({ ...s }),
    go(dt) { if (!a.to) return; const d = Math.hypot(a.to.x - a.x, a.to.z - a.z), k = Math.min(1, 4 * dt / (d || 1)); a.x += (a.to.x - a.x) * k; a.z += (a.to.z - a.z) * k; if (k === 1) { const { done } = a.to; a.to = null; done(true); } } };
  return a;
}
let trouble = null; process.on('unhandledRejection', e => { trouble ??= e; });
/** The frame of index.js, as far as these three need it. He reads a line in half a second, or not at all: reads(false). */
function place(memory = {}) {
  const mem = structuredClone(memory), P = room.points, log = { said: [], shown: [], won: [], lost: [], panels: [] }, waits = [], spots = [], laid = [], things = {}, line = [];
  const CUT = Symbol('cut'); let doing = null, talks = false, keys = null, reading = true, id = null, visit = 0;
  const WHO = Object.fromEntries(Object.entries({ granny: P.granny.ravine, despo: P.despo.ravine, stavros: P.stavros.bank }).map(([k, p]) => [k, actor({ id: k, x: p.x, z: p.z })]));
  const hero = { ...P0, yaw: 0, carrying: null, frozen: false, carry(o) { const was = hero.carrying; hero.carrying = o; return was; }, face() {}, act: async () => true, freeze(v) { hero.frozen = v; } };
  const later = secs => new Promise(done => waits.push({ at: game.time + secs, done })), keep = () => {}, did = (k, v = true) => { mem[k] = v; };
  /** As in game/stage.js: whoever leaves cuts every scene at the `await` where it is, its `finally` runs, and what follows it never happens. */
  const scene = (name, f) => { const mine = visit, dead = () => mine !== visit, cut = () => { const p = Promise.reject(CUT); p.catch(() => {}); return p; }, s = { wait: secs => dead() ? cut() : later(secs), look() {}, walk: async (who, x, z) => Object.assign(hero, { x, z }), skipped: false }; return new Promise((ok, no) => f(s).then(v => { if (!dead()) ok(v); }, e => { if (e !== CUT) no(e); })); };
  const game = { mem, shared: {}, hero, time: 0, ui: {}, view: null, writing, sound(what) { assert.equal(typeof what, 'string'); }, keys(map) { keys = map; }, scene, keep, won: (ids, o) => log.won.push([ids, o]), lost: (ids, o) => log.lost.push([ids, o]), note: x => log.panels.push(x), panel() {}, frame() {}, input: {} };
  async function talk() { if (talks) return; talks = true; while (line.length) { const t = line.shift(); for (const [i, [who, text]] of t.all.entries()) { t.between?.(i); assert.equal(typeof text, 'string', `${who} says nothing`); if (t.shows?.[i]) log.shown.push(text); game.ui.saying = true; do await later(.5); while (!reading); game.ui.saying = false; log.said.push(`${who}: ${text}`); } t.done(); await 0; } talks = false; }
  const tell = (by, lines, o = {}) => { const all = [lines].flat().map(l => Array.isArray(l) ? l : [by, l]); return !all.length ? Promise.resolve() : new Promise(done => { line.push({ all, ...o, done }); talk(); }); };
  const act = async (goal, f) => { if (doing) return null; doing = { goal }; return scene('act', async s => { try { return await f(s); } finally { doing = null; } }); }, counts = {};
  const ctx = { game, mem, shared: game.shared, room, P, WHO, hero, lines: L, views: { gap: {} }, keep, did, tell, act, film: async () => {}, pause: later, near: (a, b, r) => Math.hypot(a.x - b.x, a.z - b.z) < r, wrong: k => (mem.fails = { ...mem.fails, [k]: counts[k] = (counts[k] ?? 0) + 1 })[k], panel: (k, make) => { log.panel = k; if (k) make(); }, button: () => ({ hidden: false }), word: () => ({ classList: { add() {} }, set() {}, look() {}, dataset: {} }),
    busy: () => !!doing, talking: () => talks || line.length > 0, walks: { on: () => null, seen: () => false, asked() {} }, lay(t, k) { things[k] = t; laid.push(t); spots.push(...t.spots); return t; }, exam: async (who, sheet, { give, after }) => { await tell(who, give); if (log.refuses) { mem.over = { [who]: true }; await tell(who, L.LATER); return false; } mem.sheets = { [who]: true }; await tell(who, after); return true; } };
  const S = { ground: createGround(ctx), crane: createCrane(ctx), crossing: createCrossing(ctx) };
  /** In again, by the door: what is remembered is all there is. */
  function enter(p = P0) {
    const { cart, sacks, bridge, open, hold, ground, closed } = stands(mem); room.cart.put(cart); room.sacks.put(sacks); room.bridge.put(bridge); room.bridge.open(open); room.crane.hold(hold); room.ground.put(ground); if (closed) room.ground.close({ fast: true });
    visit++; waits.length = 0; talks = game.ui.saying = false; doing = null; Object.assign(hero, p, { frozen: false }); line.length = 0; id = turn(mem); for (const x of Object.values(S)) x.load?.();
  }
  /** Where the frame has everybody. */
  function posts() { const want = { granny: !mem.letter ? P.granny.ravine : (mem.ground ?? 0) < 4 ? P.granny.ground : mem.step === 1 && !mem.gap ? P.granny.ravine : mem.crossed ? P.granny.far : P.granny.board, despo: !mem.letter ? P.despo.ravine : (mem.ground ?? 0) < 4 ? P.despo.ground : mem.crossed ? P.despo.far : P.despo.board, ...S[id]?.people?.() }; for (const k of ['granny', 'despo']) if (WHO[k].post !== want[k]) { WHO[k].post = want[k]; WHO[k].walk(want[k].x, want[k].z); } }
  async function tick() {
    game.time += DT; for (const w of waits.filter(w => w.at <= game.time)) { waits.splice(waits.indexOf(w), 1); w.done(); }
    room.update(DT, game.time, hero); for (const t of laid) t.update(DT, game.time, hero); const has = turn(mem); if (has !== id) { S[id]?.stop?.(); id = has; } for (const [k, x] of Object.entries(S)) x.update?.(DT, game.time, hero, k === id); posts(); for (const a of Object.values(WHO)) a.go(DT);
    for (let i = 0; i < 6; i++) await 0; if (trouble) { const e = trouble; trouble = null; throw e; }
    const g = S[id]?.goal?.({}); if (g) assert.ok(g.text && g.want && g.why, `a goal at every moment: ${JSON.stringify(mem)}`);
  }
  const run = async (until, secs = 90) => { const end = game.time + secs; while (!until()) { assert.ok(game.time < end, `it takes longer than ${secs} s: ${until}, ${JSON.stringify(mem)}, ${log.said.slice(-3).join(' | ')}`); await tick(); } }, rest = secs => { const end = game.time + secs; return run(() => game.time >= end, secs + 1); };
  const calm = () => run(() => !doing && !talks && !line.length), at = spot => { const v = k => typeof spot[k] === 'function' ? spot[k]() : spot[k]; return Math.hypot(Math.max(0, Math.abs(hero.x - spot.x) - (spot.w ?? 0) / 2), Math.max(0, Math.abs(hero.z - spot.z) - (spot.d ?? 0) / 2)) <= (v('reach') ?? 1.2); };
  const all = () => [...spots, ...Object.values(S).flatMap(x => x.spots ?? [])], offered = name => { const o = all().find(o => o.id === name); return !!o && at(o) && !doing && !!(o.when?.() ?? true); };
  const go = async (x, z) => { Object.assign(hero, { x, z }); await tick(); }, use = async name => { const o = all().find(o => o.id === name); assert.ok(offered(name), `${name} does not answer him: ${JSON.stringify(mem)}`); o.do(); await tick(); }, press = code => keys?.[code]?.();
  enter(); return { P, S, WHO, game, hero, mem, log, slab: things.crane, enter, tick, run, rest, calm, go, use, offered, press, reads: v => { reading = v; }, get doing() { return doing; }, get id() { return id; } };
}
const plain = list => list.map(x => Array.isArray(x) ? x[1] : x), has = (log, text) => log.said.some(t => t.endsWith(`: ${text}`));
/** Everything up to the row: the letter is read, and he stands between the two heaps. */
async function toRow(g) { await g.run(() => has(g.log, L.GROUND.hello[2][1])); g.S.ground.talk.despo(); await g.run(() => g.mem.letter); await g.go(43.6, -8); await g.run(() => has(g.log, L.GROUND.here[1])); await g.calm(); }
const lays = async (g, n) => { await g.go(45, -8.1); await g.use('heap-a'); assert.ok(g.hero.carrying); await g.go(45.1 - .9 * (n - 1), -8); await g.use('lay-a'); await g.run(() => g.mem.ground === n, 12); await g.calm(); };
/** He writes: each open line one after the other. '·' is left alone. */
async function writes(g, text) {
  const S = g.slab; await g.go(32.6, -16.4); await g.run(() => !S.locked && !S.busy, 12);
  for (const [k, body] of text.split(' ').entries()) { if (body === '·') continue; const i = S.lines.flatMap((l, i) => l.open ? [i] : [])[k]; assert.ok(S.write(i), `he may write line ${i}`); while (S.lines[i].body !== null) S.wipe(); for (const c of body) S.type(c); S.done(); S.write(null); await g.rest(.3); await g.calm(); await g.run(() => !S.busy, 6); }
}
const pulls = async (g, fast = true) => { await g.go(P0.x - 6.4, -10.2); await g.run(() => g.offered('crane-lever'), 8); await g.use('crane-lever'); assert.ok(g.doing); if (fast) for (let i = 0; i < 40 && g.press('KeyE') === false; i++) await g.rest(.25); if (fast) g.press('KeyE'); await g.run(() => !g.doing, 120); await g.rest(.1); await g.calm(); await g.rest(.2); };

test('on the ground: the letter, three pairs that come in together, and the board that goes', async () => {
  const g = place(before('ground')); await toRow(g); assert.equal(g.mem.letter, true); assert.ok(!g.offered('lay-a'), 'with nothing on his head there is nothing to lay');
  for (const n of [1, 2, 3]) { await lays(g, n); assert.ok(has(g.log, L.GROUND.laid[n - 1][1])); assert.equal(g.hero.carrying, null); assert.equal(g.WHO.despo.holds === null || n < 3, true); }
  assert.ok(!g.offered('heap-a'), 'no place is left'); await g.go(42.6, -8); await g.use('sign-s'); await g.run(() => g.mem.ground === 4, 8); await g.calm(); assert.ok(has(g.log, L.GROUND.done)); assert.equal(turn(g.mem), 'crane');
  const said = g.log.said.map(t => t.replace(/^\w+: /, '')); assert.deepEqual(said, plain([...L.GROUND.hello, ...L.GROUND.letter, ...L.GROUND.here, ...L.GROUND.laid, L.GROUND.done]), 'every line once, in the order of the script');
});

test('on the ground nothing gets stuck: early, twice, in the middle, gone and back', async () => {
  const g = place(before('ground')); await g.go(43.6, -8); await g.rest(8); assert.ok(!g.offered('heap-a') && !has(g.log, L.GROUND.here[0]), 'before the letter nobody lays anything');
  g.enter(); g.S.ground.talk.despo(); g.S.ground.talk.despo(); await g.run(() => g.mem.letter); await g.calm(); assert.equal(g.log.said.filter(t => t.endsWith(L.GROUND.letter[0][1])).length, 1, 'twice asked, once read'); assert.ok(g.log.said.findIndex(t => t.endsWith(L.GROUND.hello[2][1])) < g.log.said.findIndex(t => t.endsWith(L.GROUND.letter[0][1])));
  await g.go(43.6, -8); await g.run(() => has(g.log, L.GROUND.here[1])); await g.calm(); await g.go(45, -8.1); await g.use('heap-a'); await g.go(20, 20); assert.ok(g.hero.carrying, 'he walks off with it, and keeps it'); g.S.ground.stop(); assert.equal(g.hero.carrying, null, 'but not into another place'); g.enter();
  await g.go(43.6, -8); await g.run(() => g.offered('heap-a') || g.hero.x !== 43.6 || !g.doing && has(g.log, L.GROUND.here[1])); await g.calm(); await lays(g, 1);
  await g.go(45, -8.1); await g.use('heap-a'); await g.go(44.2, -8); await g.use('lay-a'); await g.rest(.4); g.enter(); assert.equal(g.mem.ground, 1, 'gone in the middle of a pair: it does not count'); await g.go(43.6, -8); await g.calm(); await lays(g, 2); g.enter(); await g.go(43.6, -8); await g.calm(); await lays(g, 3); g.enter();
  await g.go(42.6, -8); await g.calm(); await g.use('sign-s'); await g.run(() => g.mem.ground === 4, 8);
});

/* The boards of the script, row by row. */
const TABLE = {
  0: { empty: ['· ·'], noStop: ['aSb ·'], noMate: ['aS ε', 'Sb ε'], beside: ['abS ε', 'Sab ε'], one: ['ab ·'], noPair: ['ε ·'], lean: ['aaSb ε', 'aSbb ε'], turned: ['bSa ε'], twoByTwo: ['aaSbb ε'], onlyHere: ['aaabbb ·'], other: ['aSb b', 'aSbS ε', 'ab aabb'] },
  1: { empty: ['D · ·'], kept: ['ε · ·', 'ε dD ε'], noStop: ['D dD ·', 'D Dd ·'], under: ['dS dD ε'], one: ['D d ·', 'd · ·'], twoByTwo: ['D dd ·', 'D dDd ε'], onlyHere: ['D ddd ·'], other: ['D da ε', 'D aDb ε'] },
  2: { empty: ['XY · ·'], swapped: ['YX bYc ε'], onePiece: ['X bYc ε'], noStop: ['XY bYc ·'], noMate: ['XY bY ε', 'XY Yc ε'], beside: ['XY bcY ε'], one: ['XY bc ·'], noPair: ['XY ε ·'], lean: ['XY bbYc ε'], turned: ['XY cYb ε'], copied: ['XY aYb ε'], twoByTwo: ['XY bbYcc ε'], onlyHere: ['XY bbcc ·'], other: ['XYY bYc ε', 'XY XY ε'] }
};
/** At the board of this step, with everything of before it. */
async function toBoard(step) { const mem = before('crane', [0, 2, 3][step]), g = place(mem); await g.go(32.6, -16.4); await g.run(() => !g.slab.locked && !g.slab.busy, 30); return g; }
for (const step of [0, 1, 2]) test(`the crane, step ${step + 1}: every wrong board of the script is built, falls as it should, and Δέσπω says why`, async () => {
  const g = await toBoard(step), stage = STAGE[step]; let n = 0;
  for (const [row, boards] of Object.entries(TABLE[step])) for (const text of boards) {
    if (text !== '· ·') await writes(g, text); const list = g.slab.rules(), v = judge(list, stage), from = g.log.said.length; assert.equal(v.row, row, `${text}: ${v.row}`);
    await pulls(g, n++ > 0); const said = g.log.said.slice(from).map(t => t.replace(/^\w+: /, '')), help = teaches(stage, L.CRANE[stage].help, v, list, n);
    const want = [...n === 1 ? [L.CRANE.alone] : [], ...!step && v.steps.length ? [L.CRANE.dips[Math.min(n, 3) - 1]] : [], ...despo(stage, v), ...help ? [help] : []]; assert.deepEqual(said, want, `${text}`);
    assert.equal(g.mem.step ?? 0, step); assert.equal(g.mem.tries, n); assert.equal(g.hero.frozen, false); assert.equal(room.bridge.word, stands({ step }).bridge.replace('S', ''), `${text}: what stood there stands there again`);
    /* and on the board he may put it right, and is asked for the line that did it */
    if (v.line !== null) { const a = asked(stage, g.slab.lines, { bad: v.line }); assert.ok(a.asks, text); }
    for (const l of g.slab.lines) if (!l.open) assert.ok(l.body, 'what is given stays');
    g.mem.rules = { n: 1, text: undone(step, g.slab.text()) }; g.enter({ x: 32.6, y: 0, z: -16.4 }); await g.run(() => !g.slab.locked && !g.slab.busy, 30); await g.calm();
  }
  assert.ok(g.log.lost.length === n && !g.log.won.length);
});

test('right: the third a is the one of Σταύρος, the middle closes, and both arches stand', async () => {
  const g = place(before('crane')); await g.go(32.6, -16.4); await g.run(() => has(g.log, L.CRANE.pairs.hello[1])); await writes(g, 'aSb ε'); assert.equal(g.mem.rules.text, RIGHT[0]); await pulls(g, false);
  assert.equal(g.mem.step, 1); assert.equal(room.bridge.word, 'aaabbb'); for (const [, t] of L.CRANE.pairs.done) assert.ok(has(g.log, t)); assert.equal(g.slab.lines.length, 2, 'D is not there before anybody has spoken of it');
  await g.go(30.6, 1.2); await g.run(() => g.mem.gap, 20); await g.calm(); await writes(g, 'D dD ε'); await pulls(g, false); assert.equal(g.mem.step, 2); assert.equal(room.bridge.word, 'aaadddbbb'); for (const [, t] of [...L.CRANE.middle.done, ...L.CRANE.pieces.hello]) assert.ok(has(g.log, t));
  assert.deepEqual(g.slab.lines.map(l => l.left), ['S', 'X', 'X', 'D', 'D'], 'every S on the board is an X now'); await writes(g, 'XY'); assert.ok(has(g.log, L.CRANE.pieces.second)); assert.deepEqual(g.slab.lines.map(l => l.left), ['S', 'X', 'X', 'D', 'D', 'Y', 'Y']); await writes(g, 'XY bYc ε'); await pulls(g, false);
  assert.equal(g.mem.step, 3); assert.equal(room.bridge.word, WORD[2]); assert.equal(room.cart.at, 'over'); assert.equal(turn(g.mem), 'crossing'); assert.equal(g.log.won.length, 3); assert.ok(!g.log.lost.length); assert.ok(g.log.won.every(([, o]) => o.hard === 2)); assert.equal(new Set(g.log.said).size, g.log.said.length, 'nothing is said twice');
});

test('right all but one line: Δέσπω changes it herself, and it goes on', async () => {
  for (const [step, text, line] of [[0, 'aSb ab', 1], [1, 'D dD d', 3], [2, 'XY bYc bc', 6]]) {
    const g = await toBoard(step); await writes(g, text); await pulls(g); const T = L.CRANE[STAGE[step]]; for (const t of T.atLeast) assert.ok(has(g.log, t), t); assert.equal(g.mem.step, step + 1); assert.equal(room.bridge.word, WORD[step]);
    assert.ok(g.mem.rules.text.split('\n')[line].endsWith('→ ε'), g.mem.rules.text); assert.equal(judge(rules(g.mem.rules.text.replaceAll('\n', ' ').replaceAll(' → ', '→')), STAGE[step]).ok, true);
  }
});

test('the crane: early, twice, in the middle, gone and back', async () => {
  const g = place(before('crane')); await pulls(g); assert.ok(has(g.log, L.CRANE.pairs.empty), 'the lever before anything is written'); await writes(g, 'aSb ·'); g.enter(); assert.equal(g.slab.lines[0].body.join(''), 'aSb', 'half a board is remembered');
  await g.go(31, -10.2); await g.run(() => g.offered('crane-lever')); await g.use('crane-lever'); await g.rest(5); g.enter(); assert.equal(room.bridge.word, 'aabb', 'gone while it builds'); assert.equal(g.mem.step ?? 0, 0); await g.rest(6); assert.equal(room.bridge.word, 'aabb');
  await writes(g, '· ε'); await pulls(g); assert.equal(g.mem.step, 1); await pulls(g).catch(() => {}); await g.run(() => g.mem.gap, 30); assert.ok(has(g.log, L.CRANE.middle.hello[0][1]), 'the lever before he has looked: from here one sees it as well'); assert.equal(g.mem.step, 1);
});
test('over his own word: letter by letter, back again and over, and the paper holds nobody', async () => {
  const g = place(before('crossing')); await g.go(27, 0); await g.go(24, 0); await g.go(32, 0); assert.ok(!g.mem.crossed); await g.go(13, 0); await g.go(8.5, 0); await g.run(() => g.mem.crossed, 3); await g.calm(); for (const t of L.CROSSING.done) assert.ok(has(g.log, t)); assert.ok(!has(g.log, L.ROPE.up));
  g.log.refuses = true; g.S.crossing.talk.stavros(); await g.run(() => has(g.log, L.ROPE.up), 20); assert.ok(has(g.log, L.LATER)); g.log.refuses = false; g.S.crossing.talk.stavros(); await g.run(() => g.mem.sheets?.stavros, 10); await g.calm(); assert.ok(has(g.log, L.CROSSING.written)); assert.equal(g.log.said.filter(t => t.endsWith(L.ROPE.up)).length, 1, 'she says it once');
  const later = place({ ...before('rope') }); await later.rest(3); assert.ok(!has(later.log, L.ROPE.up), 'and not to somebody who comes back');
});
void BUILT; void STEPS;
