/* The cuckoo of the bakery in Ρολογάδες, and all else there that moves (src/courses/k25/town/oven.js): the first errand of the town is told with it, by somebody who builds on it without asking.
   So it is held here to what it promises: the bird never stays outside, nothing jumps, nothing goes through anything, it costs what it may, and it is the same on the first day for everybody. No WebGL required. */
import assert from 'node:assert/strict';
import test from 'node:test';
import * as THREE from 'three';
import { pose } from '../src/engine/shapes.js';

function canvas() {
  const c = { width: 1, height: 1, style: {} };
  const g = new Proxy({}, { get: (o, k) => k === 'getImageData' ? (x, y, w, h) => ({ data: new Uint8ClampedArray(w * h * 4) }) : k === 'measureText' ? () => ({ width: 9 }) : k === 'canvas' ? c : k in o ? o[k] : () => g });
  c.getContext = () => g; return c;
}
globalThis.document ??= { createElement: canvas, addEventListener() {} }; globalThis.addEventListener ??= () => {};
const { AT, createOven, fixtures, LENSES, SEE, SHOP, OUT, FAR, NOTE, CALL } = await import('../src/courses/k25/town/oven.js');
const { tools } = await import('../src/courses/k25/town/kit.js'), sounds = await import('../src/courses/k25/town/sounds.js');

const FRAME = 1 / 60, HAND = .1;   /* a hand's breadth, metres */
const heard = [], slices = [];
let clock = 0, slice = performance.now();
const oven = await createOven({ sound: (name, o) => heard.push({ name, at: clock + (o.delay ?? 0), ...o }), rest: async () => { slices.push(performance.now() - slice); slice = performance.now(); } });
const { forge, mesh, line, puffs } = oven.probe, parts = forge.parts, P = mesh.geometry.attributes.position;
const step = (secs, each) => { for (let t = 0; t < secs - 1e-9; t += FRAME) { clock += FRAME; oven.update(FRAME); each?.(); } };
const corners = names => names.flatMap(n => Array.from({ length: parts[n].n }, (_, i) => [P.getX(parts[n].from + i), P.getY(parts[n].from + i), P.getZ(parts[n].from + i)]));
const BIRD = ['bird', 'bill', 'jaw', 'wingL', 'wingR'], MOVES = [...BIRD, 'arm', 'door', 'pull', 'cone'];
/* The same luck every time. */
let seed = 7; const dice = () => (seed = seed * 16807 % 2147483647) / 2147483647;

test('on the first day the door is shut, the basket is full of coal, nothing smokes, and nobody has to call anything', () => {
  assert.deepEqual(oven.state, { door: 0, out: 0, pull: 0, mouth: null, counter: null, basket: 'black', smoke: false, steam: false });
  assert.ok(!oven.busy); oven.update(FRAME);
  assert.ok(!puffs.mesh.visible, 'no smoke is drawn while nothing burns');
  /* The bird is inside its case, behind the door, and the door lies flat before the hole. */
  for (const [, , z] of corners(BIRD)) assert.ok(z > 0 && z < .5, 'the bird at rest is in the case, ' + z);
  const door = corners(['door']); assert.ok(Math.max(...door.map(p => p[2])) - Math.min(...door.map(p => p[2])) < .06);
  /* Where a tray may lie there is none: every corner of it is one point, and no dot of it is drawn. */
  for (const where of ['mouth', 'counter']) { const all = corners([where]); assert.equal(all.length, 300); for (const p of all) assert.deepEqual(p, all[0]); }
  /* Black buns: darker than a third of white, all of them. */
  const k = mesh.geometry.attributes.color, b = parts.basket; for (let i = 0; i < b.n; i++) assert.ok(k.getX(b.from + i) + k.getY(b.from + i) + k.getZ(b.from + i) < .5);
});

test('it is built in steps of a few milliseconds, as two things to draw, and with what stands still it is under 1,400 triangles and 8 objects', () => {
  /* The town is built while he still walks in the plain: the slowest step of it, on a computer that does other things too. */
  assert.ok(slices.length >= 6 && Math.max(...slices) < 40, 'steps of ' + slices.map(s => s.toFixed(1)));
  const drawn = []; oven.group.traverse(o => { if (o.isMesh || o.isPoints) drawn.push(o.name); });
  assert.deepEqual(drawn, ['oven', 'oven lines', 'oven smoke']);
  /* What fixtures() builds into the town, counted as the town counts: a triangle with a black line is two. */
  const share = { n: 0 }, sink = { add() {} }, t = tools(sink, { plain: 0, plank: 0, ink: 0, none: 0, sign: 0 }, [], pose(), 0, share, { clock: [0, 0, 1, 1], cog: [0, 0, 1, 1] });
  const still = fixtures(t, t); assert.equal(still, share.n); assert.ok(still > 150 && still < 330, still + ' triangles stand still');
  const { objects, triangles } = oven.count();
  assert.ok(objects <= 8, objects + ' objects'); assert.ok(triangles > 900 && triangles < 1400, triangles + ' triangles');
  /* A tray in somebody's hands is as light as the one it replaces is simple: one thing to draw, no line. */
  for (const s of ['raw', 'gold', 'pale', 'black']) { const o = oven.tools[s]; assert.equal(o.children.length, 1); assert.equal(o.children[0].geometry.attributes.position.count / 3, 100); assert.equal(oven.tools[s], o, 'made once'); }
  for (const o of [oven.parcel, oven.bun]) { assert.ok(o.isObject3D && o.children.length === 2 && o.children[1].material === line.material, 'paper has a black line'); assert.ok(o.children[0].geometry.attributes.position.count / 3 < 90); }
  /* No shader of its own: the picture's and the line's are those the town has already (batch.js lean, ink.js with the carousel's numbers). */
  assert.equal(mesh.material.customProgramCacheKey(), 'lean 0.5'); assert.equal(line.material.userData.gone, 45); assert.equal(FAR, 45);
  assert.equal(oven.tools.gold.children[0].material, mesh.material); assert.equal(oven.parcel.children[0].material, mesh.material);
});

test('the bird comes out, calls twice and is in again with the door shut after 1.6 s, however often one calls', () => {
  assert.equal(OUT, 1.6); assert.equal(sounds.CALL, CALL, 'the tape has its two notes as far apart as the bird bows');
  const rest = Float32Array.from(P.array);
  /* One call. */
  heard.length = 0; const t0 = clock; oven.cuckoo(); assert.ok(oven.busy);
  let far = 0, open = 0; step(OUT, () => { far = Math.max(far, oven.state.out); open = Math.max(open, oven.state.door); });
  assert.ok(far > .98 && far < 1.08 && open > .98 && open < 1.08, 'all the way out, and a little further');
  assert.deepEqual(oven.state.door, 0); assert.deepEqual(oven.state.out, 0); assert.ok(!oven.busy);
  assert.deepEqual(Array.from(P.array), Array.from(rest), 'every corner is where it was');
  /* What is heard: the door, the two notes when the bird bows to the first, the door. Each from the clock, and up to 30 m. */
  assert.deepEqual(heard.map(h => h.name), ['flap', 'cuckoo', 'flap']);
  assert.ok(Math.abs(heard[1].at - t0 - NOTE) < .002, 'the first note at ' + (heard[1].at - t0)); assert.ok(heard[2].at - t0 > 1.45 && heard[2].at - t0 < OUT);
  for (const h of heard) { assert.ok(Math.abs(h.x - 4.68) < .01 && Math.abs(h.z - 19.7) < .2 && h.far === 12 && h.gain === 1); }
  oven.look({ x: 4.68, y: 4, z: 19.7 + 31 }); assert.ok(oven.cuckoo({ silent: true }) === oven); step(OUT);
  oven.look({ x: 4.68, y: 4, z: 19.7 + 37 }); heard.length = 0; oven.cuckoo(); step(OUT); assert.ok(heard.every(h => h.gain === 0), 'nobody hears it from 37 m');
  oven.look({ x: 4.68, y: 4, z: 24 }); heard.length = 0; oven.cuckoo({ silent: true }); step(OUT); assert.equal(heard.length, 0, 'silent');
  /* Called again and again, at any moment of it. */
  for (let n = 0; n < 60; n++) {
    oven.cuckoo({ silent: true });
    for (let k = 0, calls = 1 + Math.floor(dice() * 4); k < calls; k++) { step(dice() * 1.7); oven.cuckoo({ silent: true }); }
    step(OUT);
    assert.ok(!oven.busy && oven.state.door === 0 && oven.state.out === 0, 'run ' + n);
    assert.deepEqual(Array.from(P.array), Array.from(rest), 'run ' + n);
  }
});

test('nothing jumps more than a hand in a frame: not when it is called again in the middle, and not the chain', () => {
  let most = 0, where = '';
  const was = new Float32Array(P.array.length), keep = () => was.set(P.array);
  const moved = label => { for (const n of MOVES) for (let i = parts[n].from; i < parts[n].from + parts[n].n; i++) { const d = Math.hypot(P.getX(i) - was[i * 3], P.getY(i) - was[i * 3 + 1], P.getZ(i) - was[i * 3 + 2]); if (d > most) { most = d; where = `${n} ${label}`; } } keep(); };
  keep();
  for (let n = 0; n < 80; n++) {
    oven.cuckoo({ silent: true }); moved('call');
    if (n % 3 === 0) { oven.chain({ silent: true }); moved('pull'); }
    for (let k = 0, again = Math.floor(dice() * 4); k < again; k++) {
      step(dice() * 1.5, () => moved('between'));
      if (dice() < .6) oven.cuckoo({ silent: true }); else oven.chain({ silent: true });
      moved('again');   /* the call itself moves nothing: it begins where it is */
    }
    step(OUT + .2, () => moved('after'));
  }
  assert.ok(most > .03 && most < HAND, `${most.toFixed(3)} m in a frame, ${where}`);
  /* One pull is a hand's breadth down and up again, the cone answers, and both hang as before. */
  heard.length = 0; let low = 0, high = 0; const y = n => P.getY(parts[n].from + parts[n].n - 1), pull0 = y('pull'), cone0 = y('cone');
  oven.chain(); step(1.7, () => { low = Math.min(low, y('pull') - pull0); high = Math.max(high, y('cone') - cone0); });
  assert.ok(low < -.09 && low > -.13, 'the pull goes down by ' + -low); assert.ok(high > .09 && high < .14, 'the cone goes up by ' + high);
  assert.equal(y('pull'), pull0); assert.equal(y('cone'), cone0); assert.equal(oven.state.pull, 0);
  assert.deepEqual(heard.map(h => h.name), ['clack']); assert.ok(Math.abs(heard[0].x - 4.87) < .001 && Math.abs(heard[0].z - 19.62) < .001, 'the pull hangs where the spot of the town is');
});

test('the bird goes through nothing: not the wall, not the frame of its hole, not its own door, the roof of its clock or the awning', () => {
  const HOLE = { x0: -2.97 - .21, x1: -2.97 + .21, y0: 2.11, y1: 2.53 }, DEEP = .5, AWNING = -2.33;   /* metres of the shop: its wall is z 0, the street z > 0 */
  const inv = new THREE.Matrix4(), v = new THREE.Vector3();
  const check = () => {
    /* The door swings right round to lie on the case: under the awning's rail (3.17 at the wall) by more than half a metre, and west of its cloth. */
    for (const [x, y, z] of corners(['door'])) assert.ok(z > .5 && x < AWNING && y < 2.6, `the door: ${x.toFixed(3)} ${y.toFixed(3)} ${z.toFixed(3)}`);
    for (const [x, y, z] of corners([...BIRD, 'arm'])) {
      assert.ok(z > 0, `behind the wall: ${z.toFixed(3)}`); assert.ok(x < AWNING - .15, `at the awning: ${x.toFixed(3)}`);
      /* Its own roof: two slopes from 3.12 down by .6 for every .62, 7 cm thick, as deep as the case and 9 cm more. */
      if (z < DEEP + .09) assert.ok(y < 3.12 - .1 - Math.abs(x + 2.97) * .6 / .62, `in its own roof: ${x.toFixed(2)} ${y.toFixed(2)} ${z.toFixed(2)}`);
    }
    /* Whatever of the bird is in the front of the case at this moment is inside the hole. */
    for (const [x, y, z] of corners([...BIRD, 'arm'])) if (z > DEEP - .03 && z < DEEP + .02) assert.ok(x > HOLE.x0 && x < HOLE.x1 && y > HOLE.y0 && y < HOLE.y1, `through the wood round its hole: ${x.toFixed(3)} ${y.toFixed(3)}`);
    /* And nothing of it is inside the leaf of the door, wherever that has swung to. */
    inv.copy(parts.door.at).invert();
    for (const p of corners(BIRD)) { v.set(...p).applyMatrix4(inv); assert.ok(!(v.x > -.42 && v.x < 0 && v.y > HOLE.y0 && v.y < HOLE.y1 && v.z > -.035 && v.z < .005), `in its door: ${v.toArray().map(n => n.toFixed(3))}`); }
  };
  oven.cuckoo({ silent: true }); step(OUT, check);
  for (let n = 0; n < 25; n++) { oven.cuckoo({ silent: true }); step(dice() * 1.6, check); oven.cuckoo({ silent: true }); step(OUT, check); }
  /* It comes out as far as it is long, and a little more: one sees all of it before the wall. */
  oven.cuckoo({ silent: true }); step(.6); const out = corners(['bird']).map(p => p[2]); assert.ok(Math.min(...out) > DEEP + .02 && Math.max(...out) < 1.15, `${Math.min(...out)} to ${Math.max(...out)}`); step(OUT);
});

test('a tray lies in the mouth or on the counter in four states that nobody mixes up, and the basket has coal or bread', () => {
  const k = mesh.geometry.attributes.color, mean = n => { const p = parts[n], s = [0, 0, 0]; for (let i = p.from; i < p.from + p.n; i++) { s[0] += k.getX(i); s[1] += k.getY(i); s[2] += k.getZ(i); } return s.map(v => v / p.n); };
  const size = n => { const c = corners([n]), ys = c.map(p => p[1]); return Math.max(...ys) - Math.min(...ys); }, far = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]);
  for (const where of ['counter', 'mouth']) {
    const seen = {};
    for (const s of ['raw', 'gold', 'pale', 'black']) {
      assert.equal(oven.put(where, s), oven); assert.equal(oven.state[where], s);
      const c = corners([where]); seen[s] = { colour: mean(where), high: size(where) };
      /* It lies where it should: on the counter (7.87 to 9.3 · 3.91), or on the hearth before the black of the oven, between its two fires. */
      const [x, y, z] = where === 'counter' ? [8.78, 3.91, 19.02] : [7.65, 3.97, 16.94];
      for (const p of c) assert.ok(Math.abs(p[0] + SHOP[0] - x) < .4 && p[1] + SHOP[1] > y - .001 && p[1] + SHOP[1] < y + .2 && Math.abs(p[2] + SHOP[2] - z) < .22, `${where} ${s}: ${p}`);
    }
    for (const a of Object.keys(seen)) for (const b of Object.keys(seen)) if (a < b) assert.ok(far(seen[a].colour, seen[b].colour) > .1, `${where}: ${a} and ${b} are of one colour`);
    assert.ok(seen.raw.high < seen.gold.high - .05, 'dough has not risen'); assert.ok(seen.pale.high < seen.gold.high - .02, 'what came out too early has sunk');
    oven.put(where, null); assert.equal(oven.state[where], null); for (const p of corners([where])) assert.deepEqual(p, corners([where])[0]);
  }
  assert.throws(() => oven.put('shelf', 'gold'), /mouth/); assert.throws(() => oven.put('mouth', 'burnt'), /black/); assert.throws(() => oven.basket(true), /gold/);
  const coal = mean('basket'); oven.basket('gold'); const bread = mean('basket'); assert.ok(bread[0] > coal[0] + .3 && bread[0] > bread[2] + .2, 'golden'); assert.equal(oven.state.basket, 'gold');
  oven.basket('black'); assert.ok(far(mean('basket'), coal) < 1e-6);
});

test('smoke comes out of the mouth while something burns, steam stands over the counter, a black tray smokes by itself, and all of it ends puff by puff', () => {
  const alive = () => oven.probe.air.filter(p => p.on).length, at = puffs.mesh.geometry.attributes.position, size = puffs.mesh.geometry.attributes.more;
  oven.look({ x: 7, y: 4.5, z: 24 }); step(4); assert.equal(alive(), 0); assert.ok(!puffs.mesh.visible);
  oven.smoke(true); step(.2); const few = alive(); step(3); assert.ok(few < 3 && alive() === 10 && puffs.mesh.visible, 'it begins with one puff and grows');
  for (let i = 0; i < 10; i++) if (size.getX(i) > 0) { assert.ok(Math.abs(at.getX(i) - 7.65) < 1 && at.getY(i) > 4.7 && at.getY(i) < 6.3 && at.getZ(i) > 16.7 && at.getZ(i) < 19.3, 'smoke stays under the roof of the shop'); assert.ok(size.getZ(i) < .4, 'dark'); }
  oven.smoke(false); step(.3); assert.ok(alive() > 6, 'what is in the air lives its life out'); step(3); assert.equal(alive(), 0); assert.ok(!puffs.mesh.visible);
  oven.steam(true); step(3); assert.equal(alive(), 5); for (let i = 10; i < 15; i++) assert.ok(Math.abs(at.getX(i) - 8.78) < .5 && at.getY(i) > 4 && at.getY(i) < 5 && size.getZ(i) === 1); oven.steam(false); step(3); assert.equal(alive(), 0);
  oven.put('counter', 'black'); step(3); assert.equal(alive(), 4, 'a thread of smoke over coal'); for (let i = 15; i < 19; i++) assert.ok(Math.abs(at.getX(i) - 8.78) < .2 && at.getY(i) > 4 && Math.abs(at.getZ(i) - 19.02) < .2);
  oven.put('counter', 'gold'); step(3); assert.equal(alive(), 0);
  /* In somebody's hands it smokes where he is, as soon as it is in a picture. */
  const scene = new THREE.Scene(), hand = new THREE.Group(); hand.position.set(5.6, 4.1, 22.4); scene.add(hand); hand.add(oven.tools.black); scene.updateMatrixWorld();
  step(3); assert.equal(alive(), 4); for (let i = 15; i < 19; i++) assert.ok(Math.abs(at.getX(i) - 5.6) < .2 && at.getY(i) > 4.2 && at.getY(i) < 5 && Math.abs(at.getZ(i) - 22.4) < .2, 'the thread follows the tray');
  hand.visible = false; step(3); assert.equal(alive(), 0); hand.remove(oven.tools.black); oven.put('counter', null);
  /* From beyond 45 m, or behind a house, nothing of it is drawn at all. */
  const works = oven.group.children[0];
  oven.look({ x: 4.68, y: 5, z: 19.3 + 44 }); assert.ok(works.visible); oven.look({ x: 4.68, y: 5, z: 19.3 + 46 }); assert.ok(!works.visible);
  oven.look({ x: 7, y: 4.5, z: 24, hides: () => true }); assert.ok(!works.visible); oven.smoke(true); step(1); assert.ok(!puffs.mesh.visible);
  /* Through the lens of the clock one only hears the chain: smoke or steam would tell what the oven does. The clock itself is there. */
  for (const [w, h] of [[1280, 720], [844, 390], [390, 844]]) { oven.look(LENSES.clockface(w, h).from); step(.1); assert.ok(works.visible && !puffs.mesh.visible, `${w}×${h}: smoke before the clock`); oven.look(LENSES.bakery(w, h).from); step(.1); assert.ok(puffs.mesh.visible); }
  oven.smoke(false); step(3);
  /* Nor from behind its own house: from the square, whose picture is the heaviest of the town, and from the street above. But past the corner by the stair one sees the clock, over the edge of the roof the awning's end, and from inside the shop everything. */
  for (const [x, y, z] of [[9, 16.8, .2], [9, 15.6, -.2], [12, 16.4, -3], [4, 16.2, .9], [3, 8.3 + 2.4, 10.5], [0, 10, 8], [7, 10.4, 14]]) { oven.look({ x, y, z }); assert.ok(!works.visible, `drawn for nobody from ${[x, y, z]}`); }
  for (const [x, y, z] of [[2.6, 4.6, 19], [4.7, 11.5, 19], [7.6, 4.6, 17], [6.2, 4.4, 20.8], [0, 4.4, 27]]) { oven.look({ x, y, z }); assert.ok(works.visible, `missing from ${[x, y, z]}`); }
  oven.look({ x: 9, y: 16.8, z: .2, whole: true, hides: () => false }); assert.ok(works.visible, 'the tools see everything');
  oven.look({ x: 7, y: 4.5, z: 24, hides: () => false }); assert.ok(works.visible);
});

test('three lenses for three shapes of screen: under the lip of the awning, nothing of the oven behind the clock, and the clock over the drawing', () => {
  /* Half of what a screen shows up and down for every metre of distance: a tall narrow one opens its lens (engine/view.js). */
  const up = (w, h) => Math.max(Math.tan(27.5 * Math.PI / 180), Math.min(1, .62 * h / w));
  /* Where a point of the town is in the picture of a lens, in halves of the screen: −1 to 1 from left to right and from bottom to top. Outside that it is not in the picture. */
  const eye = ({ from, at, across }, w, h) => {
    const f = new THREE.Vector3(at.x - from.x, at.y - from.y, at.z - from.z), own = f.length(); f.normalize();
    const r = new THREE.Vector3().crossVectors(f, new THREE.Vector3(0, 1, 0)).normalize(), u = new THREE.Vector3().crossVectors(r, f), v = up(w, h), d = new THREE.Vector3();
    return { from, own, stays: across / 2 / (v * w / h) / own, sees(x, y, z) { d.set(x - from.x, y - from.y, z - from.z); const deep = d.dot(f); return { x: d.dot(r) / deep / (v * w / h), y: d.dot(u) / deep / v, deep }; },
      holds(...p) { const q = this.sees(...p); return q.deep > .3 && Math.abs(q.x) < 1 && Math.abs(q.y) < 1; } };
  };
  /* What belongs to the clock: its ridge, the ends of its roof, the foot of its case, and its two chains down to the pull at its lowest. */
  const CLOCK = [[4.68, 6.12, 19.6], [4.06, 5.5, 19.6], [5.3, 5.5, 19.6], [4.28, 4.42, 19.8], [5.08, 4.42, 19.8], [4.87, 3.76, 19.62]];
  const MOUTH = [[6.62, 3.97, 16.7], [8.68, 3.97, 16.7], [7.65, 5.17, 16.7]], TRAY = [8.78, 4.23, 19.02];
  for (const [w, h] of [[1280, 720], [844, 390], [390, 844], [360, 800], [1024, 768], [768, 1024]]) {
    const b = eye(LENSES.bakery(w, h), w, h), c = eye(LENSES.clockface(w, h), w, h), d = eye(LENSES.design(w, h), w, h), shape = `${w}×${h}`;
    assert.deepEqual(oven.lens('bakery', w, h), LENSES.bakery(w, h));
    /* None stands back from where it was put: behind each is a house, or the ground. In the street (19.3 to 24.65), over its paving, or high over the roofs. */
    for (const [name, l] of Object.entries({ b, c, d })) assert.ok(l.stays <= 1, `${shape}: ${name} would stand back ${l.stays} times`);
    assert.ok(b.from.z > 23.5 && b.from.z < 24.6 && b.from.y > 4.2 && b.from.y < 4.8, `${shape}: bakery`); assert.ok(c.from.z > 19.9 && c.from.z < 24.6 && c.from.y > 3.24 && c.from.y < 3.6, `${shape}: clockface`);
    /* bakery: the clock, the mouth of the oven, the counter and its tray, the basket, and three who stand there, heads and feet: under the clock, at the mouth, beside the basket. */
    for (const p of [...CLOCK, ...MOUTH, TRAY, [9.08, 3.75, 19.84], [AT.under[0], 4.7, AT.under[2]], [AT.under[0], 3, AT.under[2]], [7.43, 4.3, 17.4], [7.43, 3, 17.4], [10.15, 5, 20.6], [10.15, 3, 20.6]]) assert.ok(b.holds(...p), `${shape}: bakery leaves out ${p}: ${JSON.stringify(b.sees(...p))}`);
    /* All of it under the lip of the awning: its hem hangs down to 5.48 over the line z 21.75, from x 5.32 east. The ridge of the clock is seen under it, or west of it. */
    { const k = (b.from.z - 21.75) / (b.from.z - 19.6), x = b.from.x + (4.68 - b.from.x) * k, y = b.from.y + (6.12 - b.from.y) * k; assert.ok(x < 5.32 || y < 5.46, `${shape}: the awning hangs before the clock, ${y}`); }
    /* clockface: all of the clock, and nothing of the oven. It stands west of the line from the far end of the oven's mouth (8.68 · 16.7) past the post of the shop front (5.75 · 19.3),
       so the wall is before the oven, and it looks up so steeply that the counter with a tray on it is under the picture. */
    for (const p of CLOCK) assert.ok(c.holds(...p), `${shape}: clockface leaves out ${p}: ${JSON.stringify(c.sees(...p))}`);
    assert.ok(c.from.x < 5.75 - (8.68 - 5.75) / (19.3 - 16.7) * (c.from.z - 19.3) - .5, `${shape}: clockface sees the oven`);
    assert.ok(!c.holds(...TRAY) && c.sees(...TRAY).y < -1.03, `${shape}: the counter is in the picture of the clock: ${JSON.stringify(c.sees(...TRAY))}`);
    /* design: from the south and from above: the three places of the drawing (r 1.2), and over them the ridge of the clock, its pull and the corner of the awning (SEE). */
    assert.ok(d.from.z > 30 && d.from.y > 12);
    for (const p of [[-3.3, 3, 22.4], [3.3, 3, 22.4], [0, 3, 27.3], [0, 3, 21.2], ...SEE.map(q => [q.x, 3 + q.up, q.z])]) assert.ok(d.holds(...p), `${shape}: design leaves out ${p}: ${JSON.stringify(d.sees(...p))}`);
  }
  /* What the drawing on the ground has to hold besides its own circles (land/plan.js `see`): the ridge of the clock, its pull, the corner of the awning. */
  assert.equal(SEE.length, 3); assert.ok(Math.abs(SEE[0].x - 4.68) < .01 && SEE[0].up > 3.1); assert.ok(Math.abs(SEE[1].x - 4.87) < .01 && Math.abs(SEE[1].z - 19.62) < .01); 
  /* Whoever stands where AT says is not before what is to be seen. In the picture of the bakery neither the listener nor who pulls is before the pull; in that of the drawing the tray she shows is over the edge of the roof
     opposite (6.8 high at z 24) and west of the awning (from x 5.32, hem at 5.48 over z 21.75). BODY: half as wide as one of them is, wings and all. */
  const BODY = .42, wide = eye(LENSES.bakery(1280, 720), 1280, 720), pull = wide.sees(AT.pull[0], AT.pull[1], AT.pull[2]).x;
  for (const at of [AT.under, AT.pulls]) { const a = wide.sees(at[0] - BODY, 4, at[2]).x, b = wide.sees(at[0] + BODY, 4, at[2]).x; assert.ok(pull < a - .01 || pull > b + .01, `somebody at ${at} is before the pull`); }
  for (const [w, h] of [[1280, 720], [390, 844]]) {
    const { from } = LENSES.design(w, h), [x, y, z] = AT.shows, over = (dx, up, at) => { const k = (from.z - at) / (from.z - z); return [from.x + (x + dx - from.x) * k, from.y + (y + up - from.y) * k]; };
    assert.ok(over(0, .95, 24)[1] > 6.85, `${w}×${h}: the roof opposite is before the tray she shows`); const [u, v] = over(.4, 1.2, 21.75); assert.ok(u < 5.32 || v < 5.4, `${w}×${h}: the awning is before it`);
  }
});
