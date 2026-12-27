/* Growth that gives way to whoever walks through it (src/engine/tufts.js) without a picture: the spring under every spot, who presses where and for how long, that nothing stands
   where nothing grows, that it sleeps while nobody is near, and that a weak computer gets less of it. How it looks is seen in pictures only. */
import test from 'node:test';
import assert from 'node:assert/strict';
const THREE = await import('three'), { createField, createTufts } = await import('../src/engine/tufts.js'), { detail } = await import('../src/engine/pace.js');

const DT = 1 / 60;
/** A field of its own, in the middle of growth without end unless `grows` says otherwise. after(secs, each): so long goes by. */
const fresh = (grows = () => 1) => { const f = createField({ grows }); f.move(0, 0); return Object.assign(f, { after(secs, each) { for (let t = 0; t < secs - 1e-9; t += DT) { each?.(t); f.step(DT); } return f; } }); };
/** Somebody goes from x0 to x1 along z = 0, that fast. */
const goes = (f, x0, x1, speed, then) => { const way = Math.abs(x1 - x0), dir = Math.sign(x1 - x0); for (let t = 0; t * speed < way; t += DT) { f.walk(x0 + dir * t * speed, 0, dir * speed, 0, 1); f.step(DT); then?.(x0 + dir * t * speed); } };

test('a spot that is pressed goes down at once and stays down while it is held; let go, it comes up, swings over to the other side, and is still', () => {
  const f = fresh(), tips = [];
  f.after(.5, () => f.walk(0, 0, 0, 0, 1, true));
  assert.ok(f.lean(.6, 0) > .8, `whoever lies there has it flat within half a second: ${f.lean(.6, 0).toFixed(2)}`); assert.ok(f.awake > 0);
  f.after(4.9); assert.ok(f.lean(.6, 0) > .8, 'and it stays so for the seconds it is held');
  /* how far the spot beside the middle leans to the east, from the moment it is let go */
  const lean = () => f.way(.6, .2)[0]; let over = 0, last = 1, most = 0;
  f.after(12, () => { const l = lean(); tips.push(l); if (l < -.02 && last >= -.02) over++; last = l; most = Math.min(most, l); });
  assert.ok(over >= 1 && over <= 3, `it swings over once or twice, not ${over} times`); assert.ok(most < -.08 && most > -.7, `as far as ${most.toFixed(2)}`);
  assert.equal(f.awake, 0, 'and then all of it is at rest'); assert.equal(f.lean(.6, 0), 0); assert.equal(f.step(DT), false, 'and nothing is worked out any more');
});

test('in front of him they lean away before he is there, at his sides they part, behind him the lane stays for some seconds and closes', () => {
  const f = fresh(); let early = 0;
  goes(f, -6, 0, 4.6, x => { if (x < -1.2 && x > -1.3) early = Math.max(early, f.lean(-.4, 0)); });
  assert.ok(early > .15, `a spot .8 m ahead leans already: ${early.toFixed(2)}`);
  assert.ok(f.way(-2, 0)[0] > .5, 'what was under his way lies along it'); assert.ok(f.way(-2, .5)[1] > .1 && f.way(-2, -.5)[1] < -.1, 'what was beside it lies outwards, on both sides');
  assert.equal(f.lean(-2, 2.2), 0, 'and two metres beside it nothing has moved');
  assert.ok(f.lean(-3, 0) > .5, 'a second after he passed, the lane is there');
  f.after(1); assert.ok(f.lean(-1, 0) > .4, 'and a second later still');
  f.after(9); assert.equal(f.awake, 0, 'ten seconds later it has closed, and all is at rest');
});

test('slow steps part them gently and they are up again at once; a run presses them down; a sprint leaves the longest lane; over them he presses nothing', () => {
  const deep = speed => { const f = fresh(); let most = 0; goes(f, -5, 0, speed, x => { most = Math.max(most, f.lean(x - .5, 0)); }); return { f, most }; };
  const slow = deep(1.5), run = deep(4.6), dash = deep(7.8);
  assert.ok(slow.most > .25 && slow.most < run.most - .15, `slow ${slow.most.toFixed(2)}, run ${run.most.toFixed(2)}`); assert.ok(run.most > .7);
  slow.f.after(.8); assert.ok(slow.f.lean(-2.5, 0) < .12, 'behind slow steps nothing stays down');
  const closed = ({ f }) => { let t = 0; while (f.lean(-2.5, 0) > .2 && t < 20) { f.step(DT); t += DT; } return t; };
  const a = closed(run), b = closed(dash); assert.ok(a > .8 && a < 5, `the lane of a run is seen for ${a.toFixed(1)} s`); assert.ok(b > a, `that of a sprint longer: ${b.toFixed(1)} s`);
  const f = fresh(); for (let t = 0; t < 1; t += DT) { f.walk(0, 0, 4.6, 0, 0); f.step(DT); } assert.equal(f.awake, 0, 'whoever is over the ears touches none');
  const stands = fresh(); stands.after(1, () => stands.walk(0, 0, 0, 0, 1)); assert.ok(stands.lean(.2, 0) > .3, 'they lean away from whoever stands in them'); assert.ok(stands.lean(1.2, 0) < .02, 'and only right beside him');
});

test('whoever comes down sends a ring outwards: the near spot leans first, the far one later, both away from him, and all is still again', () => {
  const f = fresh(), when = {}; f.ring(0, 0, 1);
  f.after(3, t => { for (const r of [.8, 2]) if (!when[r] && f.lean(r, 0) > .08) when[r] = t; });
  assert.ok(when[.8] < when[2], `at .8 m after ${when[.8]?.toFixed(2)} s, at 2 m after ${when[2]?.toFixed(2)} s`); assert.ok(when[2] < 1);
  const g = fresh(); g.ring(0, 0, 1); g.after(.35); assert.ok(g.way(1, .2)[0] > .05, 'outwards');
  f.after(8); assert.equal(f.awake, 0);
});

test('nothing stands where nothing grows, and nothing is pressed there: the card reads between the spots what the place has said of each', () => {
  const f = fresh((x, z) => x > 1 ? 1 : x > .6 ? .8 : 0);
  assert.ok(f.grown(3, 0) === 1 && f.grown(-2, 0) === 0); assert.ok(f.grown(.8, 0) > .5 && f.grown(.8, 0) < .9, 'at the edge: something stands there, in the open');
  assert.ok(f.grown(.35, 0) < .5, 'and a hand further out nothing does');
  goes(f, -4, -1, 4.6); assert.equal(f.awake, 0, 'whoever runs on bare ground wakes nothing');
  goes(f, 0, 3, 4.6); assert.ok(f.awake > 0); assert.equal(f.lean(-.4, 0), 0);
  /* the square of numbers goes along with him: what comes in at one side is asked anew, and stands upright */
  f.move(40, 0); assert.equal(f.awake, 0); assert.equal(f.grown(41, 3), 1); f.move(40.4, 0); assert.equal(f.grown(52.5, 3), 1);
});

/* ---------- All of it ---------- */
const camera = (x, y, z) => { const c = new THREE.PerspectiveCamera(55, 16 / 9, .1, 160); c.position.set(x, y, z); c.updateMatrixWorld(); return c; };
const make = (more = {}) => { const heard = [], t = createTufts({ map: { picture: null, across: 1.3, up: .55 }, grows: x => x > 10 ? 1 : 0, y: 1, lid: .8, on: { brush: e => heard.push(['brush', e.speed]), land: e => heard.push(['land', e.hard]) }, ...more }); return { t, heard }; };
const drawn = t => t.group.visible ? t.group.children.filter(m => m.visible).reduce((n, m) => n + Math.min(m.geometry.drawRange.count, m.geometry.index.count) / 3, 0) : 0;

test('it sleeps while nobody is near anything that grows: nothing is drawn and the sheet is whole. It is there before he is in it, and gone again when he has left and all is still', () => {
  const { t, heard } = make(), he = { x: 0, y: 1, z: 0 }, cam = camera(0, 3.2, 5); let time = 0;
  const run = (secs, speed = 0) => { for (let s = 0; s < secs; s += DT) { he.x += speed * DT; time += DT; t.update(DT, time, [he], cam); } };
  run(1); assert.equal(t.awake, false); assert.equal(t.group.visible, false); assert.ok(t.hole.value.z > 100, 'no hole'); assert.equal(t.field.awake, 0);
  run(1.3, 4.6); assert.ok(he.x < 7.7 && !t.awake, 'two and a half metres from it: still asleep');
  run(.55, 4.6); assert.ok(he.x < 9.6 && t.awake, `at ${he.x.toFixed(1)}, before he is in it, it is there`); assert.ok(1 / t.hole.value.z < .02, 'and the sheet is still whole: whoever goes along its edge sees it as thick as from afar'); run(.5, 4.6); assert.ok(he.x < 11.2 && 1 / t.hole.value.z > 4.5, 'one step in, and it is open round him');
  heard.length = 0; run(1, 4.6); assert.ok(heard.filter(h => h[0] === 'brush').length >= 7, 'one hears him go through it'); assert.ok(t.field.awake > 0);
  run(.3); heard.length = 0; run(1); assert.equal(heard.filter(h => h[0] === 'brush').length, 0, 'and nothing when he stands');
  run(3, -4.6); assert.ok(he.x < 5); run(8); assert.equal(t.awake, false, 'he has left, the lane has closed: asleep'); assert.equal(t.group.visible, false); assert.ok(t.hole.value.z > 100);
});

test('everybody presses it down, not only the one in the middle; whoever jumps comes down in a ring; and nobody is asked who is not there any more', () => {
  const { t, heard } = make({ grows: () => 1 }), he = { x: 0, y: 1, z: 0 }, she = { x: 3, y: 1, z: 2 }, cam = camera(0, 3.2, 5); let time = 0;
  const run = (secs, crowd, each) => { for (let s = 0; s < secs; s += DT) { time += DT; each?.(s); t.update(DT, time, crowd, cam); } };
  run(1, [he, she], () => { she.x += 3 * DT; }); assert.ok(t.field.lean(5, 2) > .3, 'where she walked'); assert.equal(t.field.lean(-3, -3), 0);
  heard.length = 0; run(.7, [he, she], s => { he.y = 1 + Math.max(0, .68 * Math.sin(s / .6 * Math.PI)); }); assert.deepEqual(heard.filter(h => h[0] === 'land').length, 1, 'he came down once'); assert.ok(t.field.awake > 0);
  run(1, [he]); she.x = 40; run(.1, [he, she]); assert.equal(t.field.lean(40, 2), 0, 'whoever is put far away has not run there');
});

test('a weaker picture gets less of it, and nearer, and its sheet stays whole; never more than 6,000 triangles, in three things to draw', () => {
  const { t } = make({ grows: () => 1 }), he = { x: 0, y: 1, z: 0 }, cam = camera(0, 3.2, 5), was = detail.step, seen = {};
  try { for (const step of ['sharp', 'normal', 'low']) { detail.step = step; for (let i = 0; i < 40; i++) t.update(DT, i * DT, [he], cam); seen[step] = { triangles: drawn(t), hole: 1 / t.hole.value.z, things: t.group.children.filter(m => m.visible).length }; } } finally { detail.step = was; }
  assert.equal(t.group.children.length, 3); assert.ok(seen.sharp.triangles <= 6000, `${seen.sharp.triangles} triangles`); assert.ok(seen.sharp.hole > 4);
  assert.deepEqual(seen.normal, seen.sharp, '«Κανονική» is as good near him, and wheat is only near him'); assert.ok(seen.low.triangles < seen.sharp.triangles / 4, JSON.stringify(seen)); assert.ok(seen.low.hole < .02, 'no hole'); assert.equal(seen.low.things, 1, 'heads only');
});

test('at 360 lines the wheat opens for the book and closes again without drawing anything extra', () => {
  const { t } = make(), he = { x: 12, y: 1, z: 0 }, cam = camera(12, 1.94, -.25), was = detail.step;
  try {
    detail.step = 'low';
    for (let i = 0; i < 30; i++) t.update(DT, i * DT, [he], cam);
    const triangles = drawn(t);
    t.update(DT, 30 * DT, [he], cam, true);
    assert.ok(1 / t.hole.value.z > 4); assert.equal(drawn(t), triangles);
    t.update(DT, 31 * DT, [he], cam);
    assert.ok(1 / t.hole.value.z < .02);
  } finally { detail.step = was; }
});
