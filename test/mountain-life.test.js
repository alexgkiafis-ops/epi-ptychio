/* The people of the quarry (src/courses/k25/mountain/life.js) in the true room of the Mountain, without a picture: hammer, ladle, handles, stone and rope are where the hands are, nobody walks
   through anything, whoever is spoken to stops, and when the bridge stands everybody does what he says he does (docs/script-mountain.md, «Όποιος φαίνεται, απαντάει»). */
import test from 'node:test';
import assert from 'node:assert/strict';
import { enter } from './kit/place.js';
const { createRoom } = await import('../src/courses/k25/mountain/room.js'), { AT, REST, WEDGE } = await import('../src/courses/k25/mountain/life.js');

const heard = [], room = {};
const g = await enter({ createPlace(game) { const r = Object.assign(room, createRoom(game)); r.heard = (what, at) => heard.push([what, at]); return { scene: r.scene, world: r.world, spots: r.folk.map(f => ({ ...f.spot, do() {} })), lightAt: r.lightAt, spawn: () => r.spawn, start() {}, stop() {}, update: r.update, probe: { room: r } }; } }, { name: 'k25/mountain' });
const V = room.scene.position.constructor, who = Object.fromEntries(room.folk.map(f => [f.id, f])), IDS = ['hammer', 'barrow', 'carrier', 'donkey', 'cauldron', 'rope'];
const point = (o, x = 0, y = 0, z = 0) => { o.updateWorldMatrix(true, false); return new V(x, y, z).applyMatrix4(o.matrixWorld); }, joint = (id, name) => point(who[id].actor.model.joints[name]), held = (id, y) => point(who[id].actor.model.joints.propR.children.find(c => c.type === 'Group'), 0, y);
const near = (p, x, y, z, e, what) => assert.ok(Math.hypot(p.x - x, p.y - y, p.z - z) < e, `${what}: ${[p.x, p.y, p.z].map(n => n.toFixed(2))} and not ${[x, y, z].map(n => n.toFixed(2))}`);
/** How deep a point is in something solid, seen from above: round, turned or straight. */
const deep = (s, x, z) => { if (s.r !== undefined) return s.r - Math.hypot(s.x - x, s.z - z); if (!s.points) return Math.min(x - s.x0, s.x1 - x, z - s.z0, s.z1 - z); const P = s.points, [cx, cz] = [0, 1].map(k => P.reduce((a, p) => a + p[k], 0) / P.length); let d = Infinity; P.forEach(([ax, az], i) => { const [bx, bz] = P[(i + 1) % P.length], l = Math.hypot(bx - ax, bz - az), side = (px, pz) => ((bx - ax) * (pz - az) - (bz - az) * (px - ax)) / l; d = Math.min(d, side(x, z) * Math.sign(side(cx, cz))); }); return d; };
/** Whoever stands in something, or in somebody else, in so many seconds. seat: where somebody sits he may be. */
async function bumps(secs) {
  const solids = room.world.solids.filter(s => s.tag !== 'actor' && !s.barrier && !moving.has(s)), out = new Map(); let n = 0;
  await g.run(secs, () => {
    if (n++ % 6) return; const all = room.folk.map(f => [f.id, f.actor.x, f.actor.z, f.actor.y, f.id === 'carrier' ? .11 : .24, f.job.pose]); all.push(['the donkey', room.folk.donkey.x, room.folk.donkey.z, room.folk.donkey.y, .36, '']);
    for (const [i, [id, x, z, y, r, pose]] of all.entries()) {
      if (pose === 'sit') continue; if (pose !== 'heave') for (const s of solids) if (s.y1 > y + .3 && s.y0 < y + 1.2 && x + r > s.x0 && x - r < s.x1 && z + r > s.z0 && z - r < s.z1 && deep(s, x, z) > -r) out.set(`${id} stands in ${[s.x0, s.x1, s.z0, s.z1].map(v => v.toFixed(1))}`, [x, z].map(v => v.toFixed(2)).join());
      for (const [jd, a, c, b, q] of all.slice(i + 1)) if (Math.abs(b - y) < 1 && Math.hypot(a - x, c - z) < r + q - .08) out.set(`${id} stands in ${jd}`, [x, z].map(v => v.toFixed(2)).join());
    }
  });
  return [...out].map(e => e.join(' at '));
}
/* what goes along with them is not in their way */
const moving = new Set(); { const was = room.world.solids.map(s => [s, s.x0, s.z0]); g.stand(36, .6, 0); room.folk.heed = false; await g.run(20); for (const [s, x, z] of was) if (Math.hypot(s.x0 - x, s.z0 - z) > .01) moving.add(s); }

test('six people work in the quarry, each with a name and something to say', () => {
  assert.deepEqual(room.folk.map(f => f.id).sort(), [...IDS].sort()); assert.equal(new Set(room.folk.map(f => f.actor.name)).size, 6);
  for (const f of room.folk) { assert.equal(f.spot.id, f.id); assert.ok(f.actor.model.triangles < 700, `${f.id}: ${f.actor.model.triangles}`); }
});

test('hammer, ladle, handles, stone and rope are where the hands are', async () => {
  const seen = {}, [bx, bz] = AT.block, [fx, fz] = AT.fire, back = who.carrier.actor.model.joints.chest.children.find(c => c.type === 'Group'); let had = back.visible;
  await g.run(70, () => {
    const { hammer, cauldron, barrow } = who;
    if (hammer.job.pose === 'swing' && hammer.job.k > .72 && hammer.job.k < .95) { seen.hit = 1; const p = held('hammer', -.91); near(p, bx, WEDGE + .17, bz + .34, .2, 'the sledge on the wedge'); assert.ok(p.y - .17 > WEDGE - .05, `it goes into the block: ${p.y}`); }
    if (hammer.job.pose === 'lean' && hammer.job.k > .1) { const y = held('hammer', -.91).y; seen.lean = 1; assert.ok(y > .04 && y < .16, `the head of the sledge lies at ${y}`); }
    if (cauldron.job.pose === 'stir' && cauldron.job.k > .2) { seen.stir = 1; const p = held('cauldron', -.67); assert.ok(Math.hypot(p.x - fx, p.z - fz) < .33 && p.y > .4 && p.y < .9, `the ladle is in the pot: ${p.x - fx} ${p.y} ${p.z - fz}`); }
    if (barrow.job.pose === 'push' && Math.abs(Math.cos(barrow.actor.yaw) + 1) < .01) { seen.push = (seen.push ?? 0) + 1; if (seen.push > 12) for (const [s, n] of [[-1, 'propL'], [1, 'propR']]) near(joint('barrow', n), barrow.actor.x + s * .29, .64, barrow.actor.z - .25, .13, 'a hand on a handle'); }
    if (back.visible !== had) { had = back.visible; const p = point(back), [x, z] = had ? AT.ledge : AT.off; seen[had ? 'taken' : 'laid'] = 1; near(p, x, REST, z + (had ? -.09 : .09), .07, had ? 'taken from where one like it lies' : 'laid where one like it lies'); }
  });
  for (const k of ['hit', 'lean', 'stir', 'push', 'taken', 'laid']) assert.ok(seen[k], `${k} was not seen in 70 seconds`);
  const a = joint('rope', 'propL'), m = new V(...AT.mast), d = m.clone().sub(a).normalize(); assert.ok(joint('rope', 'propR').sub(a).cross(d).length() < .08, 'both hands are on the rope');
  if (room.crane) assert.ok(room.world.solids.some(s => s.y0 === 0 && s.y1 === 3 && Math.abs((s.x0 + s.x1) / 2 - AT.mast[0]) < .6 && Math.abs((s.z0 + s.z1) / 2 - AT.mast[2]) < .6), 'and it is tied to the mast of bridge.js (AT.mast)');
  assert.deepEqual([...new Set(heard.map(h => h[0]))].filter(w => !['hammer', 'thud', 'bray', 'rope'].includes(w)), [], 'every sound has a name that the head of life.js knows');
});

test('nobody walks through anything', async () => { assert.deepEqual(await bumps(80), []); });

test('whoever he comes near stops, looks at him, keeps what he cannot let go of, and goes on when he has gone', async () => {
  room.folk.heed = true; const { barrow, cauldron, rope } = who;
  await g.until(() => barrow.job.pose === 'push' && barrow.job.moving, 60); g.stand(barrow.actor.x + 1.9, barrow.actor.z, 0); await g.run(.5); const z = barrow.actor.z; await g.run(3); assert.equal(barrow.actor.z, z); assert.equal(barrow.job.pose, 'push', 'he does not drop his barrow');
  g.stand(AT.fire[0] - 1.2, AT.fire[1] + 1.4, 0); await g.run(2); assert.equal(cauldron.job.pose, 'ladle'); const to = Math.atan2(g.hero.x - cauldron.actor.x, g.hero.z - cauldron.actor.z); assert.ok(Math.cos(cauldron.actor.yaw - to) > .95, 'he turns to him');
  g.stand(AT.hold[0] + 1.6, AT.hold[1] + .4, 0); await g.run(2); assert.equal(rope.job.pose, 'hold', 'nobody told him to let go'); assert.notEqual(barrow.actor.z, z, 'and the one with the barrow goes on');
  g.stand(36, .6, 0); await g.run(1); assert.equal(cauldron.job.pose, 'stir'); room.folk.heed = false;
});

test('the bridge stands: he lets go of the rope, the small one rests on the terrace, the donkey goes over, and the flat stones go back', async () => {
  room.bridge?.put?.('aaadddbbbbbcc'); room.bridge?.open?.(true); room.folk.after(true); room.folk.after(true);
  assert.deepEqual((await bumps(130)), []);
  const { rope, carrier, barrow } = who; assert.equal(rope.job.pose, 'sit'); near(rope.actor, AT.stool[0], 0, AT.stool[1], .1, 'he sits on his stone'); assert.equal(carrier.job.pose, 'sit'); near(carrier.actor, AT.seat[0], 9, AT.seat[1], .1, 'he sits over the quarry');
  g.stand(8, 4, 0); await g.run(1); assert.ok(await g.until(() => room.folk.donkey.x < 9, 90), 'the donkey is on the far bank'); g.stand(36, .6, 0); assert.ok(await g.until(() => room.folk.donkey.x > 31, 90), 'and comes back');
  assert.ok(await g.until(() => barrow.job.pose === 'pull' && barrow.job.moving, 60));
});

test('at once, backwards, and in the middle of anything', async () => {
  for (const [yes, now] of [[false, true], [true, true], [false, true], [true, false], [true, true], [false, false]]) {
    room.folk.after(yes, { now }); await g.run(1.4); const { rope, carrier } = who;
    if (now || !yes) { assert.equal(rope.job.pose, yes ? 'sit' : 'hold'); assert.equal(carrier.job.pose === 'sit', yes); near(carrier.actor, ...(yes ? [AT.seat[0], 9, AT.seat[1]] : [AT.ledge[0], 0, AT.ledge[1] - .44]), .3, 'the small one'); }
  }
  g.stand(66, -4, 0, .5); room.folk.after(true, { now: true }); await g.run(1); near(who.carrier.actor, AT.seat[0], 9, AT.seat[1], .1, 'also when nobody is near');
});
