/* «Όποιος μιλάει φαίνεται: η κάμερα πάει απαλά στον ώμο που αφήνει ελεύθερο το πρόσωπό του, σε κάθε οθόνη.» */
import test from 'node:test';
import assert from 'node:assert/strict';
import { LENS, follow, track } from '../src/engine/camera.js';
import { box, circle } from '../src/engine/physics.js';
import { aside, free, toward } from '../src/engine/shot.js';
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

test('nobody else stands between the lens and the one who speaks, and a wall that nobody sees hides nobody', () => {
  const m = meet(1.5), first = aside(m.world, m.c, WIDE, m.man, m.me), sin = Math.sin(first), cos = Math.cos(first);
  /* she stands right before the place the lens would have taken, beside the line of sight */
  const crowd = { solids: [circle(-sin * 2.2 + cos * .7, -cos * 2.2 - sin * .7, .5, 0, 1.5, { tag: 'actor', cam: false })] }, yaw = aside(crowd, m.c, WIDE, m.man, m.me);
  assert.ok(yaw !== null && Math.abs(turn(first, yaw)) > .3, `another place: ${first.toFixed(2)} → ${yaw?.toFixed(2)}`);
  assert.equal(free({ solids: [box(-3, 3, -2, -1.8, 0, 9, { cam: false })] }, 0, 1.4, 3, 0, 1.4, -4), false); assert.equal(free({ solids: [box(-3, 3, -2, -1.8, 0, 9, { cam: false, air: true })] }, 0, 1.4, 3, 0, 1.4, -4), true, 'the edge of the water');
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

test('whoever talks from further away than a face can be read is turned to, until he stands in the picture beside the pigeon', () => {
  const half = lens => Math.atan(Math.tan(lens.fov * Math.PI / 360) * lens.aspect);
  for (const lens of [WIDE, OLD, PHONE]) for (const round of [1.2, -1.2, 2.4, Math.PI]) for (const apart of [9, 14, 30]) {
    const m = meet(apart, { round }), yaw = toward(m.world, m.c, lens, m.man, m.me), label = `${apart} m away, the camera ${round} round, ${lens.aspect.toFixed(2)}`;
    assert.equal(aside(m.world, m.c, lens, m.man, m.me), null, `${label}: too far for a face`);
    assert.ok(yaw !== null, `${label}: but not too far to turn to`);
    const off = Math.abs(turn(yaw, Math.atan2(m.man.x - m.c.tx + Math.sin(yaw) * 5.1, m.man.z - m.c.tz + Math.cos(yaw) * 5.1)));   /* as the lens sees him, 5 m behind the pigeon */
    assert.ok(off > .05 && off < half(lens) * .8, `${label}: in the picture, and not behind the pigeon: ${off.toFixed(2)} of ${half(lens).toFixed(2)}`);
    assert.ok(Math.abs(turn(m.c.yaw, yaw)) < Math.abs(round) + .01, `${label}: by the shorter way`);
    m.c.yaw = yaw; assert.equal(toward(m.world, m.c, lens, m.man, m.me), null, `${label}: from there nothing more is asked`);
  }
  const near = meet(5, { round: 2 }), far = meet(80, { round: 2 }), seen = meet(14, { round: .1 });
  assert.equal(toward(empty, near.c, WIDE, near.man, near.me), null, 'close by it is aside() that looks for his face');
  assert.equal(toward(empty, far.c, WIDE, far.man, far.me), null, '80 m away the camera stays: the talk box says how far he is');
  assert.equal(toward(empty, seen.c, WIDE, seen.man, seen.me), null, 'already in the picture');
  const voice = { at: { x: 0, y: 1.6, z: -14 } };
  assert.ok(toward(empty, meet(14, { round: 2 }).c, WIDE, voice, { x: 0, y: 0, z: 0, yaw: 0 }) !== null, 'a voice with a place and no body');
  /* A wall where the camera would stand: it goes to the other side of him. */
  const open = meet(14, { round: 2 }), free = toward(empty, open.c, WIDE, open.man, open.me), eyeAt = a => [open.c.tx - Math.sin(a) * 3, open.c.tz - Math.cos(a) * 3];
  const [wx, wz] = eyeAt(free), walled = { solids: [box(wx - .6, wx + .6, wz - .6, wz + .6, 0, 4)] }, other = toward(walled, open.c, WIDE, open.man, open.me);
  assert.ok(other !== null && Math.abs(turn(other, free)) > .2, 'not into the wall');
  assert.ok(Math.hypot(...eyeAt(other).map((v, i) => v - [wx, wz][i])) > 1, 'but beside it');
});

test('nothing that stands is in front of who talks: a post, a booth or a sign sends the camera on, and where no place is clean it stays', () => {
  /* What the camera's own arm goes through hides a face all the same, and so does a neighbour. */
  const post = circle(0, -2, .1, 0, 3, { cam: false }), world = { solids: [post] };
  assert.equal(free(world, 0, 1.5, 0, 0, 1.5, -4), false, 'a post in the way');
  assert.equal(free(world, .3, 1.5, 0, .3, 1.5, -4), true, 'beside it'); assert.equal(free(world, .3, 1.5, 0, .3, 1.5, -4, .5), false, 'but not with air to spare');
  assert.equal(free(world, 0, 4, 0, 0, 3.5, -4), true, 'over it');
  assert.equal(free({ solids: [circle(0, -2, .3, 0, 1.6, { tag: 'actor', cam: false })] }, 0, 1.5, 0, 0, 1.5, -4), false, 'somebody else who stands there');
  assert.equal(free({ solids: [circle(0, -4.2, .3, 0, 1.6, { tag: 'actor', cam: false })] }, 0, 1.5, 0, 0, 1.5, -4), true, 'and he himself is never in his own way');
  assert.equal(free({ solids: [box(-1, 1, -4.6, -3.8, 0, 3)] }, 0, 1.5, 0, 0, 1.5, -3.9), true, 'the counter he stands at is his own');
  assert.equal(free({ solids: [], ground: (x, z) => z < -2 && z > -3 ? 3 : 0 }, 0, 1.5, 0, 0, 1.5, -6), false, 'a rise of the ground');
  /* The face is free of the pigeon from the side already, but a post stands exactly between the lens and it. */
  for (const lens of [WIDE, PHONE]) {
    const m = meet(1.6, { round: lens === PHONE ? .7 : .9 }), F = { x: m.man.x, z: m.man.z + .25 }, k = .55;
    assert.ok(seen(m, lens), 'free before the post');
    const hid = { solids: [circle(m.c.x + (F.x - m.c.x) * k, m.c.z + (F.z - m.c.z) * k, .1, 0, 3, { cam: false })] }, yaw = aside(hid, m.c, lens, m.man, m.me);
    assert.ok(yaw !== null && Math.abs(turn(m.c.yaw, yaw)) > .1, `${lens.aspect.toFixed(2)}: the camera moves on`);
    m.c.yaw = yaw; track(m.c, hid, m.me, 0, true);
    const from = [m.c.x, 1.4, m.c.z];
    assert.ok(free(hid, ...from, F.x, 1.4, F.z, .5) && free(hid, ...from, m.me.x, 1.4, m.me.z, .5), 'to where both are seen, with air around them');
    assert.equal(aside(hid, m.c, lens, m.man, m.me), null, 'and there it stays');
  }
  /* Far away, and the only places the camera could take are against a booth: it does not turn, the mark and the name say where he is. */
  const far = meet(14, { round: 2 }), clean = toward(empty, far.c, WIDE, far.man, far.me), a = clean, booth = { solids: [box(-1.2, 1.2, .6, 6, 0, 2.2, { cam: false })] };
  assert.ok(clean !== null); assert.equal(toward(booth, far.c, WIDE, far.man, far.me), null, 'a booth behind the pigeon, wherever the camera would stand');
  /* A wall close behind him on every side: the camera would climb and look at the floor. */
  const yard = { solids: [box(-6, 6, 1, 1.4, 0, 6), box(-6, -5.6, -3, 1, 0, 6), box(5.6, 6, -3, 1, 0, 6)] }, pressed = meet(14, { round: 2, world: yard });
  assert.equal(toward(yard, pressed.c, WIDE, pressed.man, pressed.me), null, 'no room to turn to him');
  assert.ok(Math.abs(a) < 7);
});

test('no box of the screen lies over who talks: the camera puts him beside it', () => {
  /* The open card of the task on a computer: the top left corner, 430 of 1280 and 210 of 720. The talk box of an upright phone: across the top. */
  const card = [{ l: -1, r: -.3, t: 1, b: .3 }], box = [{ l: -1, r: 1, t: 1, b: .42 }];
  const at = (m, lens, F) => { const ty = Math.tan(lens.fov * Math.PI / 360), { c } = m, sa = Math.sin(c.yaw), ca = Math.cos(c.yaw), sin = Math.sin(c.tilt), cos = Math.cos(c.tilt), dx = F.x - c.x, dy = F.y - c.y, dz = F.z - c.z, deep = dx * sa * cos - dy * sin + dz * ca * cos; return [(dz * sa - dx * ca) / deep / ty / lens.aspect, (dx * sa * sin + dy * cos + dz * ca * sin) / deep / ty]; };
  for (const [lens, over] of [[WIDE, card], [PHONE, box]]) for (const apart of [2, 5, 9, 14]) for (const round of [0, .3, -.3, 1.5, -1.5]) {
    const m = meet(apart, { round, tall: 1.9 }), yaw = aside(empty, m.c, lens, m.man, m.me, over) ?? toward(empty, m.c, lens, m.man, m.me, over);
    if (yaw !== null) { m.c.yaw = yaw; track(m.c, empty, m.me, 0, true); }
    const [x, y] = at(m, lens, { x: 0, y: 1.9 * .82, z: -apart }), o = over[0];
    assert.ok(!(x < o.r && x > o.l && y > o.b), `${apart} m, ${round}, ${lens.aspect.toFixed(2)}: his head at ${x.toFixed(2)}, ${y.toFixed(2)}`);
    assert.ok(Math.abs(x) < 1 && Math.abs(y) < 1, 'and in the picture');
  }
});
