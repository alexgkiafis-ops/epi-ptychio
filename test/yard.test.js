/* «Πας παντού στην αυλή χωρίς να κολλάς, να πέφτεις ή να βγαίνεις έξω.» And the heap of old desks across the way east: nobody gets past it, over it, onto it
   or in among the chairs that fell out of it, whoever feels his way along it is caught nowhere, and neither he nor the lens goes into what one sees of it. */
import test from 'node:test';
import assert from 'node:assert/strict';
import { PITCH, follow, track } from '../src/engine/camera.js';
import { placed } from '../src/engine/shapes.js';
import { drive, motor } from '../src/player/motor.js';
import { DESKS, DOORS, EAST, KERB, NORTH, SOUTH, STOA, WEST, facing, world } from '../src/world/layout.js';
import { explore } from '../tools/reach.mjs';

const { start, seen, back, leaks, places } = explore();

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

/* ---------- The heap of old desks ---------- */

/** What one sees of it: { desks, chairs } and `dots`, points a hand apart along every edge. Whoever asks for a desk has its pictures painted, here on a sheet that takes no paint. */
async function heap() {
  const sheet = () => { const c = { width: 1, height: 1 }, g = new Proxy({}, { get: (o, k) => k === 'getImageData' ? (x, y, w, h) => ({ data: new Uint8ClampedArray(w * h * 4) }) : k === 'canvas' ? c : () => g, set: () => true }); c.getContext = () => g; return c; }, own = globalThis.document;
  globalThis.document = { createElement: sheet };
  try {
    const { addDesks, furniture } = await import('../src/world/desks.js'), F = furniture(), dots = [], wood = [];
    addDesks({ add(shape, material, { at }) {
      if (shape !== F.desk.legs && shape !== F.chair.legs) wood.push(shape);
      const p = placed(shape, at).pos;
      for (let i = 0; i < p.length; i += 9) for (const [a, b] of [[0, 3], [3, 6], [6, 0]]) {
        const d = [0, 1, 2].map(k => p[i + b + k] - p[i + a + k]), n = Math.ceil(Math.hypot(...d) / .1);
        for (let j = 0; j < n; j++) dots.push(d.map((v, k) => p[i + a + k] + v * j / n));
      }
    } });
    return { dots, chairs: wood.filter(s => s === F.chair.wood).length, desks: wood.filter(s => s !== F.chair.wood).length, carved: wood.filter(s => s === F.carved.wood).length };
  } finally { globalThis.document = own; }
}
/** Pushes that way for some seconds → where he ends up, and what he was told he leans on */
function push(x, z, dx, dz, { secs = 5, y = 0 } = {}) {
  const m = motor(x, z, 0, y), told = new Set();
  for (let t = 0; t < secs; t += 1 / 60) { drive(m, world, { x: dx, z: dz }, 1 / 60); for (const e of m.events.splice(0)) if (e.type === 'insist') told.add(e.barrier); }
  return { x: m.body.x, y: m.body.y, z: m.body.z, told: [...told].join() };
}

test('it is the heap of the first day: forty-four desks and eighteen chairs, more than three metres high, and one with writing on it', async () => {
  const { dots, desks, chairs, carved } = await heap(), top = dots.reduce((m, d) => Math.max(m, d[1]), 0);
  assert.deepEqual([desks, chairs, carved], [44, 18, 1]); assert.ok(top > 3.3 && top < 3.4, `${top.toFixed(2)} m high`);
});

test('nobody gets past the heap, onto it, or into the strip between it and the bed', () => {
  const east = places.filter(p => p.x > EAST), at = p => `${p.x.toFixed(2)},${p.y.toFixed(2)},${p.z.toFixed(2)}`;
  assert.ok(east.some(p => p.z > 9) && east.some(p => p.z < STOA.z1), 'one stands before it on both sides');
  assert.deepEqual(east.filter(p => p.z > STOA.z1 && (p.x > DESKS[0].x0 - .34 || p.z < 8 || p.y > KERB + .01)).map(at), []);
});

test('whoever leans on it hears about it: from the tiles, from the bed, and from the arcade', () => {
  for (const [name, x, z, dx, dz, y] of [['the tiles', 14, 10, 1, 0, 0], ['the bed', 14, 5.5, 1, 0, KERB], ['the arcade', 16.3, 2.5, 0, 1, 0]]) assert.equal(push(x, z, dx, dz, { secs: 1.5, y }).told, 'desks', name);
});

test('whoever feels his way along it, however hard he pushes against it, comes to its end and is caught nowhere', () => {
  for (const hard of [10, 30, 45, 60, 75]) {
    const a = hard * Math.PI / 180, across = Math.sin(a), along = Math.cos(a);
    const north = push(15, SOUTH - .5, across, -along), south = push(15, 8.7, across, along), bed = push(14.6, 5, across, along, { y: KERB, secs: 7 });
    assert.ok(north.z < 8.4, `${hard}°, north over the tiles: caught at ${north.x.toFixed(2)}, ${north.z.toFixed(2)}`);
    for (const p of [south, bed]) assert.ok(p.z > SOUTH - .4, `${hard}°, south to the wall: caught at ${p.x.toFixed(2)}, ${p.z.toFixed(2)}`);
  }
});

test('he goes through nothing that he sees of it, and neither does the lens, wherever he stands and looks', async () => {
  const { dots } = await heap(), solid = world.solids.filter(s => s.barrier === 'desks');
  /* As high as he is. Behind it, where nobody comes, more of it lies about. */
  const [across, along] = DESKS, free = dots.filter(([x, y, z]) => y < 1.7 && !(x > across.x1 && z > along.z1) && !solid.some(s => s.edges.every(e => (x - e.x) * e.nx + (z - e.z) * e.nz < .05)));
  assert.deepEqual(free.slice(0, 5).map(d => d.map(v => v.toFixed(2)).join()), [], 'something sticks out of what one bumps into');

  const CELL = .3, cells = new Map(), key = (x, y, z) => `${Math.floor(x / CELL)},${Math.floor(y / CELL)},${Math.floor(z / CELL)}`; let least = CELL, where = '', views = 0;
  for (const d of dots) { const k = key(...d); cells.has(k) ? cells.get(k).push(d) : cells.set(k, [d]); }
  for (const p of places.filter(p => p.x > 11 && p.z > STOA.z0)) for (let yaw = 0; yaw < 6.28; yaw += Math.PI / 8) for (const pitch of [PITCH.min, 0, PITCH.start, .5, PITCH.max]) {
    const c = follow(yaw); c.pitch = pitch; views++;
    track(c, world, { ...p, yaw, moving: false }, 1 / 60, true);
    /* and on its way out to there: after a wall it comes back slowly */
    for (const k of [.4, .7, 1]) {
      const out = Math.cos(c.tilt) * c.reach * k, [x, y, z] = [c.tx - Math.sin(yaw) * out, c.ty + Math.sin(c.tilt) * c.reach * k, c.tz - Math.cos(yaw) * out];
      for (const i of [-CELL, 0, CELL]) for (const j of [-CELL, 0, CELL]) for (const l of [-CELL, 0, CELL]) for (const d of cells.get(key(x + i, y + j, z + l)) ?? []) { const far = Math.hypot(d[0] - x, d[1] - y, d[2] - z); if (far < least) { least = far; where = `from ${p.x.toFixed(1)}, ${p.z.toFixed(1)} at ${[x, y, z].map(v => v.toFixed(2))}`; } }
    }
  }
  console.log(`# ${views} views, the lens never nearer than ${least.toFixed(2)} m to a desk`);
  assert.ok(least > .15, `${least.toFixed(2)} m, ${where}`);
});
