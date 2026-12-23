/* «Πας παντού στην αυλή χωρίς να κολλάς, να πέφτεις ή να βγαίνεις έξω.» And the pile of desks: at every one of its steps
   it is a stack, it has no gap, and nobody gets past it, over it or onto it. After the last step the way ends at the gate. */
import test from 'node:test';
import assert from 'node:assert/strict';
import { STEP } from '../src/engine/physics.js';
import { HEIGHT } from '../src/player/motor.js';
import { DOORS, EAST, GATE, NORTH, PILE, SOUTH, STEPS, STOA_PILLARS, WEST, facing, outside, stack, stepOf, world, worldAt } from '../src/world/layout.js';
import { explore } from '../tools/reach.mjs';

const { start, seen, back, leaks, places } = explore({ outside: p => outside(p, 0) });
const DESKS = ['desk', 'bare', 'carved'], desks = step => PILE.pieces.filter(p => p.goes > step && DESKS.includes(p.what));

test('nobody ever leaves the yard', () => {
  const lim = (f, k) => places.reduce((a, p) => f(a, p[k]), f === Math.min ? Infinity : -Infinity).toFixed(1);
  console.log(`# ${places.length} places reached, x ${lim(Math.min, 'x')} to ${lim(Math.max, 'x')}, z ${lim(Math.min, 'z')} to ${lim(Math.max, 'z')}, highest ${lim(Math.max, 'y')}`);
  assert.deepEqual(leaks, []);
});

test('from everywhere you can get back to where you started: no traps', () => {
  const ok = new Set([start]), q = [start];
  while (q.length) for (const k of back.get(q.pop()) ?? []) if (!ok.has(k)) { ok.add(k); q.push(k); }
  const stuck = [...seen].filter(([k]) => !ok.has(k)).map(([, p]) => `${p.x.toFixed(1)},${p.y.toFixed(1)},${p.z.toFixed(1)}`);
  assert.deepEqual(stuck, []);
});

test('the open ground is reachable everywhere, not just in patches', () => {
  /* Any point that is clear of every solid should have been visited, or have a visited neighbour. */
  const flat = places.map(p => [p.x, p.z]), missed = [];
  for (let x = WEST + .5; x < EAST; x += .5) for (let z = NORTH + .5; z < SOUTH; z += .5) {
    const clear = world.solids.every(s => s.y1 <= .5 || x < s.x0 - .4 || x > s.x1 + .4 || z < s.z0 - .4 || z > s.z1 + .4);
    if (clear && !flat.some(([a, b]) => Math.hypot(a - x, b - z) < .75)) missed.push(`${x},${z}`);
  }
  assert.deepEqual(missed, []);
});

test('you can stand in front of every door', () => {
  for (const d of DOORS) {
    const [fx, fz] = facing[d.face], x = d.x + fx * .8, z = d.z + fz * .8;
    assert.ok(places.some(p => Math.hypot(p.x - x, p.z - z) < .6), `cannot reach ${d.id}`);
  }
});

/* ---------- The pile ---------- */

test('the pile gets lower twelve times, one desk at a time, and the bottom row leaves last, all of it', () => {
  assert.ok(STEPS >= 12);
  for (let step = 1; step < STEPS; step++) assert.equal(desks(step - 1).length - desks(step).length, 1, `step ${step} takes one desk`);
  const last = desks(STEPS - 1);
  assert.ok(last.length > 1 && last.every(p => p.y === 0), 'what is left before the last step stands on the ground');
  assert.equal(PILE.pieces.filter(p => p.goes > STEPS || p.goes < 1).length, 0);
  const top = step => Math.max(0, ...PILE.blocks.filter(b => b.goes > step).map(b => b.y1));
  for (let step = 1; step <= STEPS; step++) assert.ok(top(step) <= top(step - 1), `step ${step} is not higher than the one before`);
  assert.ok(top(0) > top(5) && top(5) > top(STEPS - 1) && top(STEPS) === 0);
});

test('it is a stack: nothing leaves from under something, and nothing is left in the air', () => {
  const over = (a, b) => Math.abs(a.x - b.x) < .75 && Math.abs(a.z - b.z) < .75;
  for (const p of PILE.pieces) {
    const under = PILE.pieces.filter(q => q.on < p.on - .2 && over(p, q));
    if (p.on > .01) assert.ok(under.length, `the ${p.what} at ${p.on.toFixed(2)} lies on something`);
    for (const q of under) assert.ok(q.goes >= p.goes, `the ${q.what} at ${q.on.toFixed(2)} leaves at step ${q.goes}, from under a ${p.what} that stays until ${p.goes}`);
  }
  for (const b of PILE.blocks) {
    const under = PILE.blocks.filter(c => c !== b && c.y1 <= b.y0 + .01 && c.z1 > b.z0 && c.z0 < b.z1);
    if (b.y0 > 0) assert.ok(under.length && under.every(c => c.goes >= b.goes), 'what you bump into follows the same rule');
  }
});

test('no gap ever opens: the bottom row runs from the pillar to the wall, too high to jump', () => {
  const pillar = STOA_PILLARS[1], row = PILE.blocks.filter(b => b.y0 === 0).sort((a, b) => a.z0 - b.z0);
  assert.ok(row.every(b => b.goes === STEPS), 'everything on the ground leaves at the last step');
  assert.ok(row[0].z0 - (pillar[1] + .35) < .1 && row[0].x1 > pillar[0] - .35, 'it begins at the pillar');
  let z = row[0].z0;
  for (const b of row) { assert.ok(b.z0 <= z, `a gap at z ${z.toFixed(2)}`); z = Math.max(z, b.z1); }
  assert.equal(z, SOUTH, 'it ends at the wall');
  for (const b of row) assert.ok(b.y1 > HEIGHT + STEP + .3, `a jump and a step reach ${(HEIGHT + STEP).toFixed(2)}, the row is ${b.y1.toFixed(2)} high`);
  assert.equal(PILE.low, Math.min(...row.map(b => b.y1)));
});

test('the class is counted in twelfths, and the way opens only when all of it is back', () => {
  for (let n = 0; n <= 12; n++) assert.equal(stepOf(n / 12), n);
  assert.equal(stepOf(.999), STEPS - 1);
  assert.equal(stepOf(-1), 0); assert.equal(stepOf(7), STEPS); assert.equal(stepOf(NaN), 0); assert.equal(stepOf(undefined), 0);
});

/* The east end of the yard at every step. West of it nothing changes, so that part was walked once, above. */
const EDGE = 12.5, east = step => explore({ world: worldAt(step), spawn: { x: 14, z: 10 }, outside: p => p.x < EDGE || outside(p, step) });
const name = p => `${p.x.toFixed(2)},${p.y.toFixed(2)},${p.z.toFixed(2)}`;

test('at every step before the last, nobody gets past the desks, over them or onto them', () => {
  for (let step = 0; step < STEPS; step++) {
    const r = east(step);
    assert.ok(r.places.length > 300, `step ${step}: the search went nowhere`);
    assert.deepEqual(r.places.filter(p => outside(p, step)).map(name), [], `step ${step}: out`);
    assert.deepEqual(r.places.filter(p => p.x > PILE.x0 - .3 && p.z > PILE.z0 - .3).map(name), [], `step ${step}: in or on the pile`);
    assert.deepEqual(r.places.filter(p => p.x > EAST + 1 && p.y > .5).map(name), [], `step ${step}: up on something`);
  }
});

test('after the last step the way is open as far as the gate, and no further', () => {
  const r = east(STEPS), court = r.places.filter(p => p.x > PILE.x1 + .5 && p.z > GATE.from);
  assert.deepEqual(r.places.filter(p => outside(p, STEPS)).map(name), []);
  assert.ok(court.some(p => p.x > GATE.x - 1) && court.some(p => p.z > SOUTH - 1) && court.some(p => p.z < GATE.from + 1), 'the whole court can be walked');
  assert.ok(court.every(p => p.x < GATE.x), 'the gate is shut');
  const ok = new Set([r.start]), q = [r.start];
  while (q.length) for (const k of r.back.get(q.pop()) ?? []) if (!ok.has(k)) { ok.add(k); q.push(k); }
  assert.deepEqual([...r.seen].filter(([k, p]) => p.x >= EDGE && !ok.has(k)).map(([, p]) => name(p)), [], 'and you can come back from it');
});

test('when the pile changes, whoever stands in the yard stays solid', () => {
  const porter = { x0: 0, x1: 1, z0: 0, z1: 1, y0: 0, y1: 2, tag: 'actor' }, before = world.solids.length;
  world.solids.push(porter);
  stack(3); assert.ok(world.solids.includes(porter));
  stack(STEPS); assert.ok(world.solids.includes(porter)); assert.ok(!world.solids.some(s => s.tag === 'desks'));
  world.solids.splice(world.solids.indexOf(porter), 1); stack(0);
  assert.equal(world.solids.length, before);
});
