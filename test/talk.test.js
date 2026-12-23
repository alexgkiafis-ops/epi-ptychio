/* «Όποιος μιλάει φαίνεται: η κάμερα πάει απαλά στον ώμο που αφήνει ελεύθερο το πρόσωπό του, σε κάθε οθόνη.» */
import test from 'node:test';
import assert from 'node:assert/strict';
import { LENS, follow, track } from '../src/engine/camera.js';
import { box } from '../src/engine/physics.js';
import { aside } from '../src/engine/shot.js';
import { NAMES, POSE, RATE, blank, gait } from '../src/people/poses.js';

const empty = { solids: [] }, WIDE = { fov: LENS.fov, aspect: 16 / 9 }, OLD = { fov: LENS.fov, aspect: 4 / 3 }, PHONE = { fov: LENS.fov, aspect: 390 / 844 };
const turn = (a, b) => Math.atan2(Math.sin(b - a), Math.cos(b - a));
/** The player at 0, 0 looks north at somebody `apart` metres away who looks back at him, and the camera is `round` from behind him. */
function meet(apart, { round = 0, world = empty, tall = 1.7 } = {}) {
  const me = { x: 0, y: 0, z: 0, yaw: Math.PI, moving: false }, man = { x: 0, y: 0, z: -apart, yaw: 0, tall }, c = follow(Math.PI + round);
  track(c, world, me, 0, true);
  return { me, man, c, world };
}
/** Is his face in the picture and free, from where the camera is now? */
const seen = ({ world, c, man, me }, lens) => aside(world, c, lens, man, me) === null;

test('straight behind the player the face is hidden, and the camera is sent to a shoulder from which it is not', () => {
  for (const lens of [WIDE, OLD, PHONE]) for (const apart of [1.1, 1.5, 2.2, 3.5]) for (const tall of [1.5, 1.7, 2.5]) {
    const m = meet(apart, { tall }), yaw = aside(m.world, m.c, lens, m.man, m.me), label = `${apart} m apart, ${tall} m tall, ${lens.aspect.toFixed(2)}`;
    if (tall > 2.2 && yaw === null) continue;   /* a giant looks over the pigeon's head */
    assert.ok(yaw !== null, `${label}: there is a place`);
    const by = Math.abs(turn(m.c.yaw, yaw));
    assert.ok(by > .1 && by < 1.6, `${label}: a swing, not a jump: ${by.toFixed(2)}`);
    m.c.yaw = yaw; track(m.c, m.world, m.me, 0, true);
    assert.ok(seen(m, lens), `${label}: from there he is seen`);
  }
});

test('where the face is already free, nothing moves', () => {
  for (const lens of [WIDE, OLD, PHONE]) assert.ok(seen(meet(1.6, { round: lens === PHONE ? .7 : .9 }), lens), `from the side, ${lens.aspect.toFixed(2)}`);
  const far = meet(9);
  assert.equal(aside(far.world, far.c, WIDE, far.man, far.me), null, 'nor for somebody who is far away');
});

test('a wall on one side: the camera goes round the other', () => {
  /* a wall along the east of the two, one metre away */
  const wall = { solids: [box(1, 1.4, -8, 8, 0, 4)] }, m = meet(1.5, { world: wall }), yaw = aside(wall, m.c, WIDE, m.man, m.me);
  assert.ok(yaw !== null);
  /* looking north, a camera that turns towards the east stands in the west */
  assert.ok(Math.sin(yaw) > 0, `it stands where there is room: ${yaw.toFixed(2)}`);
  m.c.yaw = yaw; track(m.c, wall, m.me, 0, true);
  assert.ok(m.c.reach > 3.5, `and keeps its distance: ${m.c.reach.toFixed(1)}`);
});

test('whoever sits and has only a head to show is seen too', () => {
  const m = meet(1.6), granny = { at: { x: 0, y: 1.25, z: -1.6 }, talk() {} }, yaw = aside(m.world, m.c, WIDE, granny, m.me);
  assert.ok(yaw !== null && Math.abs(turn(m.c.yaw, yaw)) < 1.2);
  m.c.yaw = yaw; track(m.c, m.world, m.me, 0, true);
  assert.equal(aside(m.world, m.c, WIDE, granny, m.me), null);
});

test('the new poses: somebody who knits sits, and whoever writes on the board has his arm up', () => {
  const S = { phase: .3, ...gait(.58), bounce: 1, swagger: 1, swing: 1 }, q = blank();
  for (const name of ['knit', 'give', 'teach', 'write', 'show']) assert.ok(NAMES.includes(name), name);
  for (let p = 0; p < 160; p++) {
    POSE.knit(q, p / RATE, S); assert.ok(q.sit === 1 && q.aL[2] > 60 && q.aR[2] > 60, 'both hands at the needles');
    POSE.give(q, p / RATE, S); assert.ok(q.sit === 1 && (p < 12 || q.aL[0] > 50), 'the left arm is out once it has reached');
    POSE.write(q, p / RATE, S); assert.ok(q.aR[0] > 80, 'the chalk is at the board');
  }
});
