/* Whoever walks beside him (src/game/walks.js): with him wherever he goes, and never between him and the lens. */
import test from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from 'three';
const { createWalks } = await import('../src/game/walks.js'), DT = 1 / 60;

/** An open field, him, somebody beside him, and a lens that stands so many metres behind him, looking along yaw. */
function field({ solids = [], at = [1.4, .2] } = {}) {
  const hero = { x: 0, y: 0, z: 0, yaw: 0 }, camera = new THREE.PerspectiveCamera(55, 16 / 9, .1, 160), lens = { yaw: Math.PI, reach: 5 };
  const who = { x: at[0], y: 0, z: at[1], yaw: 0, r: .4, tall: 1.5, haste: 1, on: null, aboard(on) { this.on = on; }, pose() {}, place(x, z) { this.x = x; this.z = z; }, walk() { return Promise.resolve(true); } }, talk = { now: null, wanted: null };
  const walks = createWalks({ hero, view: { camera } }, { world: { solids, floor: 0 }, talks: () => talk.now, wanted: () => talk.wanted });
  const look = () => { camera.position.set(hero.x - Math.sin(lens.yaw) * lens.reach, 2.2, hero.z - Math.cos(lens.yaw) * lens.reach); camera.lookAt(hero.x, 1.4, hero.z); camera.updateMatrixWorld(true); };
  /** How far beside the line from the lens to him she stands, or null if she is not before him. */
  const before = (to = hero) => { const e = camera.position, x = to.x - e.x, z = to.z - e.z, far = Math.hypot(x, z), sx = who.x - e.x, sz = who.z - e.z, k = (sx * x + sz * z) / far; return k > 0 && k < far - .1 ? Math.abs(sx * z - sz * x) / far : null; };
  const run = (secs, vx = 0, vz = 0) => { let hid = 0; for (let t = 0; t < secs; t += DT) { hero.x += vx * DT; hero.z += vz * DT; look(); walks.update(DT); if (who.on) Object.assign(who, { x: who.on.x, z: who.on.z, yaw: who.on.yaw }); const d = before(); if (d !== null && d < .6) hid += DT; } return hid; };
  look(); walks.beside(who); return { hero, who, lens, talk, run, before, gap: () => Math.hypot(who.x - hero.x, who.z - hero.z) };
}

test('he stands and turns the picture: whoever comes between goes to the side, and is still beside him', () => {
  const F = field(); F.run(1); const { x, z } = F.who; F.run(2); assert.ok(Math.hypot(F.who.x - x, F.who.z - z) < .1, 'she stands still as long as one sees him');
  F.lens.yaw = -Math.PI / 2 - .05;   /* now the lens is where she stands */ const passing = field(); passing.run(1); passing.lens.yaw = -Math.PI / 2; passing.run(.3); passing.lens.yaw = Math.PI; passing.run(1); assert.ok(Math.hypot(passing.who.x - 1.4, passing.who.z - .2) < .4, 'a glance to the side moves nobody');
  F.run(2.5); assert.ok(F.before() === null || F.before() > .8, `she is ${F.before()} m beside the line`); assert.ok(F.gap() < 2.6 && F.gap() > .8, `${F.gap()} m from him`); assert.equal(F.run(3), 0);
});
test('somebody else talks to him: she is out of the line at once, on the side where the other one does not stand', () => {
  const F = field({ at: [.2, -1.6] }), other = { x: 1.2, y: 0, z: 1.2, tall: 1.7 }; F.lens.yaw = 0;   /* she stands right behind him, before the lens */ F.talk.now = other; const hid = F.run(3);
  assert.ok(hid < 1.2, `for ${hid.toFixed(1)} s one saw her and not him`); assert.ok(F.before() === null || F.before() > .8); assert.ok(F.who.x < 0, 'the other one stands on the right');
});
test('he stops, and she does not stand before the one he is sent to: the arrow over that head would hang over hers', () => {
  for (const s of [1, -1]) {
    const F = field({ at: [s * 1.4, -.2] }), to = { x: s * 3.6, y: 0, z: -7, tall: 1.6 }; F.run(1); assert.ok(F.before(to) < .6, 'so she stands right before that one'); F.talk.wanted = to; F.run(.3); assert.ok(Math.hypot(F.who.x - s * 1.4, F.who.z + .2) < .3, 'a glance moves nobody');
    F.run(2.5); assert.ok(F.before(to) === null || F.before(to) > .8, `she is ${F.before(to)} m beside the line`); assert.ok(F.before() === null || F.before() > .8, 'nor before him'); assert.ok(F.gap() < 2.6 && F.gap() > .8, `${F.gap()} m from him`); const { x, z } = F.who; F.run(4); assert.ok(Math.hypot(F.who.x - x, F.who.z - z) < .1, 'and there she stays');
    F.talk.wanted = F.who; F.run(2); assert.ok(Math.hypot(F.who.x - x, F.who.z - z) < .1, 'she may be the one herself');
  }
});
test('he walks across the picture: she goes on his far side, and not before him', () => {
  for (const s of [1, -1]) { const F = field({ at: [s * -.2, 1.5] }); F.lens.yaw = Math.PI; F.run(1.5, s * 4, 0); const hid = F.run(3, s * 4, 0); assert.ok(hid < .2, `${hid.toFixed(1)} s of 3 she is before him`); assert.ok(F.gap() < 3); }
});

/* 28/12/2026, «she is moving her arms and legs fast, before she was normal, now she is flash»: her legs made up for every metre beside somebody quicker than she is. */
test('beside him her arms and legs go at the pace that is natural to her, however fast he is, and slower when she is slow', async () => {
  await import('./kit/place.js'); const { createActor } = await import('../src/people/actor.js'), { role } = await import('../src/people/cast.js');
  const scene = new THREE.Scene(), world = { solids: [], floor: 0 }, a = createActor({ scene, world, ...role('granny'), x: 0, z: 0 }), { gait } = a.model, on = { x: 0, y: 0, z: 0, yaw: 0, ground: 0, easy: true };
  const cycles = (speed, easy) => { Object.assign(on, { easy }); a.place(on.x, on.z, 0); a.aboard(on); let t = 0; const step = () => { on.z += speed * DT; a.update(DT, t += DT, null); }; for (let i = 0; i < 60; i++) step(); const from = a.stride; for (let i = 0; i < 180; i++) step(); return { a: (a.stride - from) / 3, kind: a.posed }; };
  for (const speed of [2, 2.6, 4.6, 5.6]) { const { a: n, kind } = cycles(speed, true); assert.ok(n <= 1 / gait[kind] + .01, `at ${speed} m/s she takes ${n.toFixed(2)} strides a second, and ${(1 / gait[kind]).toFixed(2)} are natural`); assert.ok(n > .5, 'and she never glides'); }
  assert.ok(cycles(.6, true).a < .75 / gait.walk, 'slowly she walks slowly'); assert.ok(cycles(4.6, false).a > 1.4 / gait.run, 'whoever is led otherwise steps for every metre');
});
