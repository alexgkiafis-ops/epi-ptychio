/* The bridge of the mountain, its crane and the ground of Δέσπω (src/courses/k25/mountain/bridge.js) without a picture: whatever stands on the board of the crane is built and falls as check.js says,
   nothing that moves can be caught in the middle, he can walk over what stands and nowhere else, and all of it is light enough. */
import test from 'node:test';
import assert from 'node:assert/strict';
const canvas = () => { const c = { width: 1, height: 1 }, g = new Proxy({}, { get: (o, k) => k === 'getImageData' ? (x, y, w, h) => ({ data: new Uint8ClampedArray(w * h * 4) }) : k === 'measureText' ? () => ({ width: 9 }) : k === 'canvas' ? c : () => g, set: () => true }); c.getContext = () => g; return c; };
globalThis.document ??= { createElement: canvas };
const THREE = await import('three'), { body, box, floorAt, move } = await import('../src/engine/physics.js');
const { createBridge } = await import('../src/courses/k25/mountain/bridge.js'), { createProps } = await import('../src/courses/k25/mountain/props.js'), { createLook } = await import('../src/courses/k25/mountain/look.js');
const { judge } = await import('../src/courses/k25/mountain/check.js');

let DT = 1 / 20;
/** The piece by itself, on a kit that only counts. Our bank and the far one are solid, between them there is nothing. */
function build() {
  const scene = new THREE.Scene(), solids = [box(29, 60, -40, 40, -9, 0), box(-10, 10, -40, 40, -9, 0)], world = { solids, surface: () => 'stone' }, count = { triangles: 0, things: 0 }, told = [], add = (s, m, { line } = {}) => { assert.ok(s.pos.every(Number.isFinite), 'a corner is nowhere'); count.triangles += s.pos.length / 9 * (line ? 2 : 1); };
  const shade = new Proxy({}, { get: () => (...a) => { assert.ok(a.flat(2).every(v => typeof v !== 'number' || Number.isFinite(v)), 'a shadow is nowhere'); return shade; } }), { mat, T } = createLook();
  const put = parts => { for (const p of parts) add(p.s, p.m, p); }, flatTop = ([x0, x1, z0, z1], y) => ({ pos: [x0, y, z1, x1, y, z1, x1, y, z0, x0, y, z1, x1, y, z0, x0, y, z0], uv: Array(12).fill(0), nor: Array(6).fill([0, 1, 0]).flat(), soft: Array(6).fill([0, 1, 0]).flat() });
  const thing = (parts, x = 0, y = 0, z = 0, turn = 0, parent = scene) => { const g = new THREE.Group(); put(parts); count.things += new Set(parts.map(p => p.m)).size + (parts.some(p => p.line) ? 1 : 0); g.position.set(x, y, z); g.rotation.y = turn; parent.add(g); return g; };
  const solid = (s, yes) => { const i = solids.indexOf(s); if (yes && i < 0) solids.push(s); if (!yes && i >= 0) solids.splice(i, 1); world.grid = null; };
  const piece = createBridge({ game: {}, scene, solids, hide: { cam: false }, mat, T, M: createProps(), b: { add }, shade, put, thinly: put, thing, paved: () => { count.triangles += 4; }, flatTop, solid, SEA: -4, heard: (what, at) => told.push([what, at]) });
  let time = 0; const tick = () => { time += DT; piece.update(DT, time, { x: 20, z: 0 }); };
  /** So many seconds go by, or as many as it takes until something is kept. → the seconds */
  const run = async (what, most = 90) => { let done = false, bad = null; what?.then(() => { done = true; }, e => { bad = e; done = true; }); let t = 0; for (; t < most && !done; t += DT) { tick(); for (let i = 0; i < 6; i++) await 0; } if (bad) throw bad; if (what) assert.ok(done, `not kept after ${most} seconds`); return t; };
  return { ...piece.api, points: piece.points, scene, world, told, count, run, piece };
}
const rules = text => text.split('\n').map(l => { const [sign, right] = l.split('→').map(t => t.trim()); return { sign, body: right === undefined || right === '?' ? null : right === 'ε' ? [] : [...right.replace(/\s/g, '')] }; });
const X = 'X → aXb\nX → D\nD → dD\nD → ε';
/* Every line of the three tables in docs/script-mountain.md at least once. [stage, the board, what stands in the end] */
const BOARDS = [
  ['pairs', 'S → aSb\nS → ε', 'aaabbb'], ['pairs', 'S → aSb\nS → ?', 'aaabbb'], ['pairs', 'S → aS\nS → ε', ''], ['pairs', 'S → Sb\nS → ε', ''], ['pairs', 'S → aS\nS → ?', ''], ['pairs', 'S → abS\nS → ε', ''], ['pairs', 'S → Sab\nS → ε', ''],
  ['pairs', 'S → ab\nS → ε', 'ab'], ['pairs', 'S → ε\nS → ε', ''], ['pairs', 'S → aaSb\nS → ε', ''], ['pairs', 'S → aSbb\nS → ε', ''], ['pairs', 'S → bSa\nS → ε', ''], ['pairs', 'S → aaSbb\nS → ε', 'aabb'], ['pairs', 'S → aaabbb\nS → ε', 'aaabbb'], ['pairs', 'S → aSb\nS → ab', 'aaabbb'], ['pairs', 'S → SaSb\nS → ε', ''], ['pairs', 'S → SS\nS → ?', null], ['pairs', 'S → ?\nS → ?', ''],
  ['middle', 'S → aSb\nS → D\nD → dD\nD → ε', 'aaadddbbb'], ['middle', 'S → aSb\nS → D\nD → ?\nD → ?', 'aaabbb'], ['middle', 'S → aSb\nS → ε\nD → dD\nD → ε', 'aaabbb'], ['middle', 'S → aSb\nS → D\nD → dD\nD → ?', null], ['middle', 'S → aSb\nS → dS\nD → dD\nD → ε', null], ['middle', 'S → aSb\nS → D\nD → d\nD → ?', 'aaadbbb'], ['middle', 'S → aSb\nS → D\nD → dd\nD → ε', 'aaaddbbb'], ['middle', 'S → aSb\nS → D\nD → ddd\nD → ε', 'aaadddbbb'],
  ['pieces', `S → XY\n${X}\nY → bYc\nY → ε`, 'aaadddbbbbbcc'], ['pieces', `S → ?\n${X}\nY → bYc\nY → ε`, ''], ['pieces', `S → XY\n${X}\nY → ?\nY → ?`, 'aaadddbbb'], ['pieces', `S → YX\n${X}\nY → bYc\nY → ε`, ''], ['pieces', `S → X\n${X}\nY → bYc\nY → ε`, 'aaadddbbb'], ['pieces', `S → XY\n${X}\nY → bYc\nY → ?`, null], ['pieces', `S → XY\n${X}\nY → bY\nY → ε`, 'aaadddbbb'], ['pieces', `S → XY\n${X}\nY → bcY\nY → ε`, 'aaadddbbbbc'],
  ['pieces', `S → XY\n${X}\nY → bc\nY → ε`, 'aaadddbbbbc'], ['pieces', `S → XY\n${X}\nY → ε\nY → ε`, 'aaadddbbb'], ['pieces', `S → XY\n${X}\nY → bbYc\nY → ε`, 'aaadddbbb'], ['pieces', `S → XY\n${X}\nY → cYb\nY → ε`, 'aaadddbbb'], ['pieces', `S → XY\n${X}\nY → aYb\nY → ε`, 'aaadddbbb'], ['pieces', `S → XY\n${X}\nY → bbYcc\nY → ε`, 'aaadddbbbbbcc'], ['pieces', `S → XY\n${X}\nY → bbcc\nY → ε`, 'aaadddbbbbbcc'], ['pieces', `S → XX\n${X}\nY → bYc\nY → ε`, null]
];
const P = build(), { bridge, crane, ground } = P;
/** Which letters a plan leaves standing, counted here once more: a place takes one stone, and what falls is gone. */
const left = v => { const at = Array(13).fill(''); for (const s of v.steps) for (const { letter, place } of s.lay) if (Number.isInteger(place) && !at[place]) at[place] = letter; for (const p of v.end.places) at[p] = ''; return at.join(''); };

test('whatever stands on the board is built as it is written, and falls as check.js says', async () => {
  for (const [stage, text, want] of BOARDS) {
    const v = judge(rules(text), stage), name = `${stage}: ${text.replace(/\n/g, ' · ')} (${v.row ?? 'right'}, ${v.end.how})`;
    await P.run(bridge.clear({ fast: true, over: stage === 'pieces' ? 'both' : 'one' })); assert.equal(bridge.word, '', `${name}: it begins with nothing`); assert.equal(bridge.boards.length, 1, 'one S hangs there');
    for (const s of v.steps) await P.run(bridge.step(s, { fast: true }));
    await P.run(bridge.fall(v.end, { fast: true })); assert.equal(bridge.word, left(v), name); if (want !== null) assert.equal(bridge.word, want, name);
    const hang = v.steps.reduce((all, s) => { const i = all.findIndex(b => b.sign === s.sign && b.space[0] === s.space[0] && b.space[1] === s.space[1]); return [...all.filter((_, k) => k !== i), ...s.boards]; }, [{ sign: 'S', space: [0, stage === 'pieces' ? 13 : 9] }]);
    assert.deepEqual(bridge.boards.map(b => `${b.sign}${b.space}`).sort(), hang.map(b => `${b.sign}${b.space}`).sort(), `${name}: the boards that are left`);
  }
});

test('a stone takes about 1.2 seconds, a fall is over soon, and fast is much quicker', async () => {
  const pair = { sign: 'S', space: [0, 9], lay: [{ letter: 'a', place: 0 }, { letter: 'b', place: 8 }], boards: [{ sign: 'S', space: [1, 8] }] };
  DT = 1 / 60; bridge.put('S'); const slow = await P.run(bridge.step(pair)); bridge.put('S'); const fast = await P.run(bridge.step(pair, { fast: true })); assert.ok(slow > 2.6 && slow < 4.4, `a pair with its board: ${slow.toFixed(1)} s`); assert.ok(fast < slow / 5, `fast: ${fast.toFixed(1)} s`);
  bridge.put('S'); let hurry = false; const p = bridge.step(pair, { fast: () => hurry }); await P.run(null, .6); hurry = true; assert.ok(await P.run(p) < .8, 'also from the middle on'); DT = 1 / 20;
  for (const [form, end] of [['aaSb', { how: 'lean', places: [0, 1, 8] }], ['aaaS', { how: 'drop', places: [0, 1, 2] }], ['aaabbb', { how: 'air', places: [2, 6] }], ['bbSaa', { how: 'turned', places: [0, 1, 7, 8] }], ['aaabbb', { how: 'gap', places: [] }]]) { bridge.put(form); const t = await P.run(bridge.fall(end)); assert.ok(t < 4, `${end.how}: ${t.toFixed(1)} s`); }
});

test('nothing can be caught in the middle: another call puts everything where the first would have ended', async () => {
  const v = judge(rules('S → aSb\nS → D\nD → dD\nD → ε'), 'middle'); bridge.put('aSb'); const all = [bridge.clear(), ...v.steps.map(s => bridge.step(s))]; await P.run(Promise.all(all)); assert.equal(bridge.word, 'aaadddbbb', 'all at once');
  for (let i = 0; i < 12; i++) { bridge.put('S'); const waits = []; for (const s of v.steps) { waits.push(bridge.step(s, { fast: i % 2 })); await P.run(null, (i * 7 % 11) * .13); } await P.run(Promise.all(waits)); assert.equal(bridge.word, 'aaadddbbb', `each cut off after ${(i * 7 % 11) * .13} s`); assert.equal(bridge.boards.length, 0); }
  bridge.put('aaabbb'); const f = bridge.fall({ how: 'air', places: [2, 6] }); await P.run(null, .2); bridge.put('aaSbb'); await P.run(f); assert.equal(bridge.word, 'aabb'); crane.hold(true); const d = crane.dip(); await P.run(null, 1); const e = crane.dip(); await P.run(null, 1); bridge.put('aaSbb'); await P.run(Promise.all([d, e]));
});

test('put(): every form of the story, and how high the road is on it', () => {
  for (const [form, word, places] of [['S', '', []], ['aaSbb', 'aabb', [0, 1, 7, 8]], ['aaabbb', 'aaabbb', [0, 1, 2, 6, 7, 8]], ['aaadddbbb', 'aaadddbbb', [0, 1, 2, 3, 4, 5, 6, 7, 8]], ['aaadddbbbbbcc', 'aaadddbbbbbcc', [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12]], ['', '', []]]) {
    bridge.put(form, { now: true }); assert.equal(bridge.word, word, form); const at = Array.from({ length: 13 }, (_, p) => p).filter(p => bridge.under(P.bridge.at(p).x) === p); assert.deepEqual(at, places, form);
  }
  bridge.put('S', { over: 'both' }); assert.deepEqual(bridge.boards, [{ sign: 'S', space: [0, 13] }]); bridge.put('aaadddbbbbbcc');
  assert.deepEqual([29.5, 28.9, 28, 25.3, 23, 18, 16, 14.5, 12.6, 10.2, 9].map(x => +bridge.height(x).toFixed(3)), [0, .2, .4, 1.2, 1.2, .2, 0, .2, .8, .2, 0], 'up over the a, level over the d, down over the b, and again');
  bridge.put('aaabbb'); assert.equal(bridge.height(23.4), null, 'no road over the hole');
});

test('he walks over what stands, and nowhere else', () => {
  const { world } = P, walk = (x, to, z = 0) => { const h = body(x, 0, z); for (let i = 0; i < 900 && Math.abs(h.x - to) > .1; i++) { h.vx = Math.sign(to - h.x) * 3; h.vz = 0; h.vy = (h.vy ?? 0); move(world, h, 1 / 60, 22); } return h; };
  bridge.put('aaadddbbbbbcc').open(true); assert.ok(walk(31, 8).x < 8.2, 'to the west'); assert.ok(walk(8, 31).x > 30.8, 'and back'); for (let x = 28.6; x > 10.2; x -= .3) if ((x > 17.75 || x < 15) && Math.abs(((x > 17 ? x - 17.75 : x - 10) + .3125) % .625 - .3125) > .1) assert.ok(Math.abs(floorAt(world, x, 0, .02, 2) - bridge.height(x)) < .01, `the ground at ${x.toFixed(1)}`);
  bridge.open(false); assert.ok(walk(31, 8).x > 29, 'shut'); bridge.put('aaabbb').open(true); const h = walk(31, 8); assert.ok(h.x > 25.2 && h.x < 26 && h.y > 1, `at the hole he stands at its edge: ${h.x.toFixed(2)}`);
  bridge.put('aaadddbbbbbcc'); const s = body(23, 1.2, 0); for (let i = 0; i < 120; i++) { s.vz = 3; s.vx = 0; move(world, s, 1 / 60, 22); } assert.ok(s.z < 1.7, 'not over the side');
});

test('Σταύρος goes where his stone goes, and gets off where the third a lies', async () => {
  bridge.put('aaSbb'); crane.hold(true); const { seat } = crane, high = seat.y; assert.ok(high > 3.5, 'he hangs in the air'); let low = high, near = 99; const dip = crane.dip(), watch = async () => { for (let i = 0; i < 400; i++) { await P.run(null, DT); low = Math.min(low, seat.y); near = Math.min(near, Math.hypot(seat.x - 25.9, seat.z)); } };
  await Promise.all([dip, watch()]); assert.ok(low < 1.4 && low > .4 && near < 1.6, `down to the opening: ${low.toFixed(2)}, ${near.toFixed(2)} m from the place of the third a`); assert.ok(Math.abs(seat.y - high) < .01, 'and up again'); assert.equal(bridge.word, 'aabb', 'it found no hold');
  bridge.put('aaabbb'); low = high; await Promise.all([crane.dip(), watch()]); assert.ok(low > 1.5, `where one lies already he stays above it: ${low.toFixed(2)}`);
  const v = judge(rules('S → aSb\nS → ε'), 'pairs'); await P.run(bridge.clear({ fast: true })); for (const s of v.steps) await P.run(bridge.step(s, { fast: true, spare: true })); assert.equal(bridge.word, 'aabbb', 'his place is left free');
  assert.equal(crane.seat, seat); await P.run(crane.down()); assert.equal(bridge.word, 'aaabbb'); assert.ok(Math.hypot(seat.x - P.points.stavros.down.x, seat.z) < 1.6 && Math.abs(seat.y - 1.1) < .15, 'he sits on the bridge'); await P.run(null, 4); await P.run(crane.down()); await P.run(crane.dip()); assert.equal(bridge.word, 'aaabbb', 'twice does nothing');
  crane.hold(true); bridge.put('aaabbb'); await P.run(crane.down({ fast: true })); assert.equal(bridge.word, 'aaabbb', 'a stone that lay there already is taken away first'); crane.lever(true).lever(false).lever();
});

test('on the ground of Δέσπω: a pair comes, and a shorter S between them', async () => {
  ground.put(0); for (let n = 1; n < 4; n++) { await P.run(ground.lay('a')); await P.run(ground.lay('b')); } await P.run(ground.lay('a')); await P.run(ground.close()); await P.run(ground.close());
  for (const n of [null, 0, 1, 2, 3]) ground.put(n); ground.put(1); const all = [ground.lay('a'), ground.lay('b'), ground.lay('a'), ground.lay('b'), ground.close()]; await P.run(Promise.all(all)); const stone = ground.take('a'); assert.ok(stone.isObject3D && !stone.parent, 'one to carry on the head'); assert.ok(ground.take('b').isObject3D);
});

test('whoever stands at one of its points stands on the ground and in nothing', () => {
  bridge.put('aaadddbbbbbcc').open(true); const { world } = P, { granny, despo, stavros, ...own } = P.points, all = { ...own, ...Object.fromEntries(Object.entries({ granny, despo, stavros }).flatMap(([who, o]) => Object.entries(o).map(([k, p]) => [`${who}.${k}`, p]))) };
  for (const [name, p] of Object.entries(all)) { if (['signS', 'lever', 'stavros.step'].includes(name)) continue; assert.ok([p.x, p.y, p.z, p.yaw].every(Number.isFinite), name); const h = body(p.x, p.y, p.z); for (let i = 0; i < 30; i++) { h.vx = h.vz = 0; move(world, h, 1 / 60, 22); } assert.ok(Math.hypot(h.x - p.x, h.z - p.z) < .06 && Math.abs(h.y - p.y) < .12, `${name}: he is pushed to ${h.x.toFixed(2)}, ${h.y.toFixed(2)}, ${h.z.toFixed(2)} from ${p.x.toFixed(2)}, ${p.y}, ${p.z.toFixed(2)}`); }
});

test('it is light enough: at most 9,000 triangles and 40 objects', () => {
  let objects = 0, live = 0; P.scene.traverse(o => { if (o.isMesh || o.isPoints) { objects++; if (o.isMesh) live += Math.min(o.geometry.attributes.position.count, o.geometry.drawRange.count) / 3; } }); const all = P.count.triangles + live; console.log(`# the bridge: ${Math.round(all)} triangles (${Math.round(live)} of them move), ${objects + P.count.things} objects and what lies in the batches`);
  assert.ok(all < 9000, `${Math.round(all)} triangles`); assert.ok(objects + P.count.things <= 40, `${objects + P.count.things} objects`);
});
