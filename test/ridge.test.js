/* The edge of the land against the sky (src/courses/k25/land/ridge.js), with mountains made up for it, and then with the real ones: the line of chalk that the
   professor draws has to lie on them when the player opens his eyes (docs/feedback.md, 25). And the strokes on their way there (class/eyes.js). */
import test from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from 'three';
globalThis.document ??= { createElement: () => ({ getContext: () => new Proxy({}, { get: () => () => ({ width: 9 }), set: () => true }) }) };
const { ridge } = await import('../src/courses/k25/land/ridge.js');
const { LANDMARKS, createCountry } = await import('../src/courses/k25/land/country.js');
const { LYING } = await import('../src/courses/k25/coast/hill.js');
const { between, seen, thick } = await import('../src/courses/k25/class/eyes.js');
const { country } = await import('../src/courses/k25/coast/waking.js');

const DEG = Math.PI / 180, eye = { x: 0, y: 2, z: 0 };
/** A mesh of triangles, each three corners [x, y, z]. moved: where it stands. */
const mesh = (tris, moved = [0, 0, 0]) => { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(tris.flat(2), 3)); const m = new THREE.Mesh(g); m.position.set(...moved); m.updateMatrix(); return m; };
const quad = (a, b, c, d) => [[a, b, c], [a, c, d]];
/** A strip of land across the south, d metres away: how high it is at each angle, from the ground up. */
const strip = (high, d, from = -90, to = 90, step = 3) => { const out = [], at = a => { const x = Math.sin(a * DEG) * d, z = Math.cos(a * DEG) * d; return [[x, -3, z], [x, high(a), z]]; }; for (let a = from; a < to; a += step) { const [p, q] = at(a), [r, s] = at(a + step); out.push(...quad(p, r, s, q)); } return out; };
const box = (x, z, w, h, y = 0) => { const v = (a, b, c) => [x + a * w / 2, b ? h : y, z + c * w / 2], ring = [[-1, -1], [1, -1], [1, 1], [-1, 1]]; return [...ring.flatMap(([a, c], i) => { const [e, f] = ring[(i + 1) % 4]; return quad(v(a, 0, c), v(e, 0, f), v(e, 1, f), v(a, 1, c)); }), ...quad(v(-1, 1, -1), v(1, 1, -1), v(1, 1, 1), v(-1, 1, 1))]; };
const mountains = a => 60 + 30 * Math.sin(a * .09) + 14 * Math.cos(a * .21), slope = (h, d) => (h - eye.y) / d;
const close = (a, b, e, what) => assert.ok(Math.abs(a - b) < e, `${what}: ${a.toFixed(5)}, and it should be ${b.toFixed(5)}`);

test('in every direction it is as high as the highest land there, whichever stands before the other', () => {
  const near = a => 20 + 16 * Math.cos((a - 30) * .05), up = ridge([mesh(strip(mountains, 900)), mesh(strip(near, 300))], eye);
  /* only at the corners: between them the land is flat, and lower than the curve it was made from */
  for (let a = -87; a <= 87; a += 3) close(up(a * DEG), Math.max(slope(mountains(a), 900), slope(near(a), 300)), 5e-4, `at ${a}°`);
  /* and between two corners it is the straight edge, not a guess: a level one is highest where it is nearest */
  const flat = ridge([mesh([[[-100, 50, 100], [100, 50, 100], [0, -3, 100]]])], eye); close(flat(0), .48, 1e-3, 'the middle of a level edge'); close(flat(30 * DEG), 48 / (100 / Math.cos(30 * DEG)), 1e-3, 'and to its side');
});

test('where there is no land it is the horizon, and it reads what has been moved to its place', () => {
  const up = ridge([mesh(strip(() => 40, 500, 20, 60))], eye, { floor: -.002 });
  assert.equal(up(-40 * DEG), -.002); close(up(40 * DEG), slope(40, 500), 1e-3, 'on the land');
  close(ridge([mesh(strip(() => 40, 500, 20, 60), [0, 30, 0])], eye)(40 * DEG), slope(70, 500), 1e-3, 'lifted by its matrix');
  /* the eye turned round: north lies before it, over the place where angles begin again */
  const north = ridge([mesh(strip(mountains, 700, 120, 240))], eye, { yaw: Math.PI }); for (const a of [150, 180, 210, -150, -179]) { const b = (a + 360) % 360; if (b % 3 === 0) close(north(a * DEG), slope(mountains(b), 700), 6e-4, `at ${a}°`); }
});

test('a tower, a mill, a house and a tree are taken off, and what is left there is the land behind them', () => {
  const land = mesh(strip(mountains, 900)), bare = ridge([land], eye), off = [];
  const stands = [box(-60, 700, 14, 190), box(-60, 700, 24, 96, 90), box(200, 600, 9, 85), box(320, 560, 5, 90), box(-420, 640, 6, 130)];
  /* the arm of a crane: broad and only a little higher than the hill behind it, but there is sky under it */
  const arm = quad([90, 66, 640], [140, 66, 640], [140, 68, 640], [90, 68, 640]);
  const up = ridge([land, mesh(stands.flat()), mesh(arm)], eye, { off });
  for (let a = -80; a <= 80; a += .25) close(up(a * DEG), bare(a * DEG), 1e-9, `at ${a}°`);
  assert.equal(off.length, 6); assert.equal(off.filter(o => o.high > .45 * o.wide).length, 5, 'and one of them only because it hangs there');
});

test('a mountain keeps its peak, a cliff its edge, and a wood on a ridge is the edge of the land', () => {
  const peak = a => 30 + Math.max(0, 90 - Math.abs(a - 12) * 9), cliff = a => a < -30 ? 20 : 70;
  close(ridge([mesh(strip(peak, 800))], eye)(12 * DEG), slope(120, 800), 1e-3, 'the peak');
  const c = ridge([mesh([...strip(cliff, 800, -90, -30), ...strip(cliff, 800, -30, 60)])], eye); close(c(-28 * DEG), slope(70, 800), 2e-3, 'on the cliff'); close(c(-34 * DEG), slope(20, 800), 2e-3, 'before it');
  /* sixty metres of trees, nine metres high, all grown together */
  const ground = strip(() => 40, 500), wood = strip(() => 49, 499, -4, 4, 1), up = ridge([mesh(ground), mesh(wood)], eye); close(up(0), slope(49, 499), 1e-3, 'in the wood'); close(up(10 * DEG), slope(40, 500), 1e-3, 'beside it');
});

test('the real country from where he lies: only the tower is taken off before the sun, the mountain stands on the right, and it costs next to nothing', () => {
  const scene = new THREE.Scene(), far = createCountry('k25/coast', { scene }), yaw = Math.atan2(LYING.at.x - LYING.from.x, LYING.at.z - LYING.from.z), off = [], up = far.ridge(LYING.from, { yaw, off });
  const to = id => { const p = LANDMARKS[id]; return Math.atan2(p.x - LYING.from.x, p.z - LYING.from.z); }, away = id => Math.hypot(LANDMARKS[id].x - LYING.from.x, LANDMARKS[id].z - LYING.from.z);
  assert.ok(off.some(o => Math.abs(((o.yaw + 360) % 360) - (to('tower') / DEG + 360) % 360) < 1 && o.high > 3), 'the tower stands on the land');
  assert.ok(up(to('tower')) < (LANDMARKS.tower.y + LANDMARKS.tower.h * .4 - LYING.from.y) / away('tower'), 'and the line goes along behind its foot');
  const right = Math.max(...[10, 15, 20, 25, 30].map(a => up(yaw - a * DEG))), left = Math.max(...[10, 15, 20, 25, 30].map(a => up(yaw + a * DEG))); assert.ok(right > left * 1.4, 'the high one is on the right');
  let last = up(yaw - 60 * DEG); for (let a = -60; a <= 60; a += .125) { const h = up(yaw + a * DEG); assert.ok(h >= -.003 && h < .4, `${a}°: ${h}`); assert.ok(Math.abs(h - last) < .03, `a jump at ${a}°`); last = h; }
  let best = Infinity; for (let i = 0; i < 12; i++) { const t = performance.now(); far.ridge(LYING.from, { yaw }); best = Math.min(best, performance.now() - t); } assert.ok(best < 75, `${best.toFixed(1)} ms`);   /* three times what a free computer needs at most, as in theory-player.test.js: ours are never free */
});

/* ---------- Strokes on the eyelids ---------- */
test('through a lens: what is before it lies where the picture shows it, and what is behind it is nowhere', () => {
  const c = new THREE.PerspectiveCamera(55, 16 / 9, .1, 260); c.rotation.order = 'YXZ'; c.position.set(82, 17.4, 1.2); c.rotation.set(.02, Math.PI / 2 - .1, .03);
  const look = seen(c), v = new THREE.Vector3();
  for (const p of [{ x: 40, y: 18, z: -3 }, { x: -833, y: 90, z: -110 }, { x: 60, y: 10, z: 12 }]) { v.set(p.x, p.y, p.z).project(c); const [x, y] = look(p); close(x, (v.x + 1) / 2, 1e-9, 'x'); close(y, (1 - v.y) / 2, 1e-9, 'y'); }
  assert.equal(look({ x: 100, y: 17, z: 1 }), null);
});
test('strokes go from one place to another with their width, and arrive exactly', () => {
  const a = [[[0, 0], [1, 1]]], b = [[[.5, .2, .4], [.7, .3, .4]]];
  assert.deepEqual(between(a, b, 0), [[[0, 0, 1], [1, 1, 1]]]); assert.deepEqual(between(a, b, 1).flat(2).map(v => +v.toFixed(9)), b.flat(2)); assert.deepEqual(between(a, b, .5)[0][0].map(v => +v.toFixed(9)), [.25, .1, .7]);
});

/* ---------- From the board to the hills (coast/waking.js) ---------- */
/** What the class leaves on the lids, as it was seen on a computer, and as from his chair, slanted and with the end of the line out of the picture. */
const ring = (x, y, r, wide) => Array.from({ length: 19 }, (_, i) => [x + Math.cos(i / 9 * Math.PI) * r / wide, y + Math.sin(i / 9 * Math.PI) * r]);
const board = (wide, slant = 0, to = .762) => { const y = x => .335 + (x - .27) * slant, b = x => [x, y(x)], up = (x, h) => [x, y(x) - h]; return [[b(.27), b(.385), b(.505), b(.64), b(to)], [b(.461), up(.461, .075), up(.462, .15), up(.482, .152), up(.502, .15), up(.503, .075), b(.503)], ring(.482, y(.482) - .122, .0222, wide), ring(.482, y(.482) - .073, .0222, wide)]; };
const lying = (width, height) => { const c = new THREE.PerspectiveCamera(55, width / height, .1, 260), { from: a, at } = LYING, flat = Math.hypot(at.x - a.x, at.z - a.z), half = Math.max(Math.tan(55 * Math.PI / 360), Math.min(1, .62 / c.aspect)); c.fov = Math.atan(half) * 360 / Math.PI; c.rotation.order = 'YXZ'; c.position.set(a.x, a.y, a.z); c.rotation.set(Math.atan2(at.y - a.y, flat), Math.atan2(at.x - a.x, at.z - a.z) + Math.PI, 0); c.updateProjectionMatrix(); c.updateMatrixWorld(); return { camera: c, width, height }; };
const far = createCountry('k25/coast', { scene: new THREE.Scene() }), place = { up: far.ridge(LYING.from, { yaw: Math.atan2(LYING.at.x - LYING.from.x, LYING.at.z - LYING.from.z), side: 80 }), point: far.point };
/** How far a point is from a polyline, in dots. */
const beside = ([x, y], line, w, h) => { let d = Infinity; for (let i = 1; i < line.length; i++) { const [a, b] = line[i - 1], [c, e] = line[i], dx = (c - a) * w, dy = (e - b) * h, px = (x - a) * w, py = (y - b) * h, k = Math.max(0, Math.min(1, (px * dx + py * dy) / (dx * dx + dy * dy || 1))); d = Math.min(d, Math.hypot(px - k * dx, py - k * dy)); } return d; };

for (const [w, h, slant, to] of [[1280, 720], [640, 360, .045, 1.2], [1920, 540], [512, 384], [1266, 585], [390, 844], [293, 633, .045, 1.2]]) test(`from the board to the hills in ${w} × ${h} dots: it begins as it was, nothing jumps, the box stands on the line, and in the end all of it is where the real things are`, () => {
  const view = lying(w, h), from = board(w / h, slant, to), at = t => country(from, view, place, t), first = at(0), last = at(1), look = seen(view.camera), size = s => { const xs = s.map(q => q[0] * w), ys = s.map(q => q[1] * h); return { x: (Math.min(...xs) + Math.max(...xs)) / 2, y: (Math.min(...ys) + Math.max(...ys)) / 2, r: (Math.max(...xs) - Math.min(...xs)) / 2 }; };
  for (const half of first.slice(0, 2)) for (const q of half) assert.ok(beside(q, from[0], w, h) < .01, 'the line begins on the line of the board');
  first.slice(2).forEach((s, i) => s.forEach(([x, y], j) => assert.ok(Math.hypot(x - from[i + 1][j][0], y - from[i + 1][j][1]) < 1e-9, 'and the box and the lamps where they were')));
  /* sixty pictures a second, for as long as it takes (rise() in coast/index.js) */
  let was = first; const pictures = 132;
  for (let i = 1; i <= pictures; i++) {
    const now = at(i / pictures), [left, right, box, yes, no] = now;
    now.forEach((s, k) => s.forEach(([x, y], j) => { const d = Math.max(Math.abs(x - was[k][j][0]), Math.abs(y - was[k][j][1])); assert.ok(d < .011, `stroke ${k} jumps ${(d * 100).toFixed(1)}% of the picture in picture ${i}`); }));
    for (const [foot, half] of [[box[0], left], [box[6], right]]) assert.ok(beside(foot, half, w, h) < 2.5, `the box is off the line in picture ${i}: ${beside(foot, half, w, h).toFixed(1)} dots`);
    const a = size(yes), b = size(no), fat = Math.max(1, Math.round(thick(w, h) * yes[0][2])); if (i > 12) assert.ok(Math.hypot(a.x - b.x, a.y - b.y) - a.r - b.r - fat > -.2, `the lamps touch in picture ${i}`);
    assert.ok(box[3][1] < Math.min(...box.map(q => q[1])) + 1e-9 && box[1][0] < box[5][0], 'the box stands upright');
    was = now;
  }
  const [left, right, box, yes, no] = last;
  assert.ok(left.at(-1)[0] < 0 && right.at(-1)[0] > 1, 'from one side of the picture to the other'); assert.ok(left[0][0] < right[0][0] && Math.abs(left[0][0] - box[0][0]) * w < .01 && Math.abs(right[0][0] - box[6][0]) * w < .01, 'open under the tower, from one foot of the box to the other');
  for (const [x, y] of [...left, ...right]) { const v = new THREE.Vector3(x * 2 - 1, 1 - y * 2, .5).unproject(view.camera).sub(view.camera.position), up = v.y / Math.hypot(v.x, v.z); assert.ok(Math.abs(up - place.up(Math.atan2(v.x, v.z))) < 1e-3, 'on the edge of the land'); }
  for (const [mark, z] of [[yes, -8.3], [no, 0]]) { const p = far.point('lamps'), [x, y] = look({ ...p, z: p.z + z }), m = size(mark); assert.ok(m.r < 1e-6 && Math.abs(m.x - x * w) < .01 && Math.abs(m.y - y * h) < 1, 'a mark on the lamp'); }
  const mast = look(far.point('tower', 118)); assert.ok(box[3][1] < mast[1] && Math.abs(box[3][0] - mast[0]) * w < .5, 'and the tower is in the box');
});
