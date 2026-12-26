/* The wheat of the Κάμπος answers whoever walks through it (src/engine/tufts.js, createWheat in plain/look.js, room.crowd in plain/index.js), in the real place and without a
   picture (test/kit/place.js): it sleeps on the road, it is there for him, for Γιαγιά and for a friend who plays at the same moment, one hears it, and no ear stands where somebody
   speaks or something is drawn. */
import test from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from 'three';
import { enter } from './kit/place.js';

const plain = await import('../src/courses/k25/plain/index.js'), g = await enter(plain, { name: 'k25/plain', mem: { met: true }, from: 'coast' });
const { room } = g.probe, wheat = room.wheat, heard = []; g.game.sound = (name, o) => heard.push([name, { ...o }]);
const count = name => heard.filter(h => h[0] === name).length;

test('on the bridge and on the road it sleeps, and his steps are steps on soil. In the wheat they are steps in straw', async () => {
  await g.run(1); assert.equal(wheat.awake, false); assert.equal(wheat.group.visible, false);
  g.stand(40, 40, Math.PI); await g.run(1.5); assert.equal(wheat.awake, false, 'in the middle of the road the wheat is three metres away on both sides');
  assert.equal(room.world.surface(null, 40, 40), 'soil'); assert.equal(room.world.surface(null, 0, 42), 'straw'); assert.equal(room.world.surface({ surface: 'stone' }, 0, 42), 'stone');
  assert.equal(count('brush'), 0);
});

test('he runs through it: it is awake, a lane lies behind him, one hears ears along him and nothing when he stands, and Γιαγιά, who comes after him, has her own lane', async () => {
  g.stand(0, 42, -Math.PI / 2); await g.run(.6); assert.ok(wheat.awake); assert.ok(1 / wheat.hole.value.z > 4, 'the sheet is open round him');
  heard.length = 0; await g.go(-8, 42, { near: .5 }); const own = heard.filter(h => h[0] === 'brush' && h[1].x === undefined);
  assert.ok(own.length >= 10, `${own.length} brushes of ears on eight metres`); assert.ok(own.slice(2, -2).every(h => h[1].gain > .5 && h[1].gain <= 1), 'his own, in the middle and as loud as he is fast');
  assert.ok(wheat.field.lean(-6, 42) > .4, `a lane behind him: ${wheat.field.lean(-6, 42).toFixed(2)}`); assert.equal(wheat.field.lean(-6, 45.5), 0);
  await g.run(.5); heard.length = 0; await g.run(1.5); assert.equal(heard.filter(h => h[0] === 'brush' && h[1].x === undefined).length, 0, 'he stands: none of his own');
  const granny = g.probe.WHO.granny; await g.until(() => Math.hypot(granny.x - g.hero.x, granny.z - g.hero.z) < 3, 30);
  assert.ok(room.crowd.includes(granny)); assert.ok(room.crowd[0] !== granny, 'he is the one in the middle');
  assert.ok(wheat.field.lean(granny.x, granny.z) > .25, `the ears lean away from her too: ${wheat.field.lean(granny.x, granny.z).toFixed(2)}`);
});

test('a friend who plays at the same moment parts it as he does, one hears him from where he is, and when he has gone nobody is asked for him', async () => {
  g.stand(0, 50, -Math.PI / 2); await g.run(4);
  const friend = { id: 7, on: true, s: { x: 5, y: 1, z: 53, act: 'run' } }, all = new Map([[7, friend]]); g.game.online = { all };
  heard.length = 0; await g.run(1.2, () => { friend.s = { ...friend.s, x: friend.s.x - 4.6 / 30 }; });
  assert.ok(wheat.field.lean(2.5, 53) > .4, `where he ran: ${wheat.field.lean(2.5, 53).toFixed(2)}`);
  const his = heard.filter(h => h[0] === 'brush' && h[1].x !== undefined); assert.ok(his.length >= 5, `${his.length} of his`); assert.ok(his.every(h => Math.abs(h[1].z - 53) < .01));
  friend.s = { ...friend.s, doing: 'hurt' }; await g.run(.6); assert.ok(wheat.field.lean(friend.s.x + .7, 53) > .8, 'knocked over, he lies in a hollow');
  all.delete(7); await g.run(.2); assert.equal(room.crowd.some(o => o.z === 53), false); friend.on = false; all.set(7, friend); await g.run(.2); assert.equal(room.crowd.some(o => o.z === 53), false, 'nor for one who is not shown');
  g.game.online = null;
});

test('no ear stands where somebody speaks or something is drawn: three metres round each of them nothing grows, and the ears of the edge are a hand outside it', () => {
  const spots = [...Object.values(room.points.lena), ...Object.values(room.points.granny).flat(), room.points.marina.platform, room.points.marina.signalOut, ...Object.values(room.points.tasos), room.points.carter];
  for (const p of spots) for (let a = 0; a < 16; a++) for (const r of [0, 1.3, 2.6]) assert.equal(room.stands(p.x + Math.cos(a * Math.PI / 8) * r, p.z + Math.sin(a * Math.PI / 8) * r), 0, `an ear ${r} m from whoever stands at ${p.x}, ${p.z}`);
  for (const [id, f] of Object.entries(room.floors)) for (let x = f.x0 - 2.6; x <= f.x1 + 2.6; x += .65) for (let z = f.z0 - 2.6; z <= f.z1 + 2.6; z += .65) assert.equal(room.stands(x, z), 0, `an ear at ${x.toFixed(1)}, ${z.toFixed(1)}, at the drawing ${id}`);
  /* the edge of the mown field west of the road, x = 14: wheat to the west of it */
  assert.equal(room.stands(13.9, 38.6), 1); assert.equal(room.stands(14.2, 38.6), .8, 'where the rows of ears stand'); assert.equal(room.stands(14.45, 38.6), 0); assert.equal(room.stands(40, 30), 0, 'the road');
  /* behind the ditch there are other places: this one goes on living beside them, and whoever walks there has none of its ears round him (the user, 26/12/2026: in the town, on the bridge and in the water of the valley) */
  for (let x = -140; x <= 220; x += 3.7) for (let z = -260; z <= 90; z += 3.7) if (x < -99.2 || x > 68.2 || z < -59.8) assert.equal(room.stands(x, z), 0, `an ear behind the ditch, at ${x.toFixed(1)}, ${z.toFixed(1)}`);
  /* and what the cards read between the spots says the same (the picture asks «more than a half») */
  wheat.field.move(14, 38.6); assert.ok(wheat.field.grown(13.8, 38.6) > .9); assert.ok(wheat.field.grown(14.5, 38.6) < .5); assert.ok(wheat.field.grown(15, 38.6) === 0);
});

test('the fields behind the ditch are painted with the far country, behind the town and under its hills, and are gone with it beside another place', () => {
  const { scene } = room, outer = []; scene.traverse(o => { if (o.material?.name === 'plain beyond') outer.push(o); }); assert.ok(outer.length > 0);
  const country = scene.getObjectByName('country'), [end, path] = ['far end', 'far path'].map(name => country.children.find(o => o.name === name));
  for (const o of outer) { assert.equal(o.parent, country); assert.ok(o.renderOrder < end.renderOrder, 'before the depth of the far picture is wiped'); assert.ok(o.renderOrder > path.renderOrder, 'after the way of the sun over the water, or it shines on the wheat'); assert.match(o.material.vertexShader, /gl_Position\.z = gl_Position\.w - \.8;/, 'with its kind of depth'); }
  const seen = o => { for (; o; o = o.parent) if (!o.visible) return false; return true; };
  scene.userData.aside(true, Infinity); assert.ok(outer.every(o => !seen(o)), 'beside another place');
  const lens = new THREE.PerspectiveCamera(55, 16 / 9, .1, 400); for (let i = 0; i < 24; i++) { lens.position.set(60, 14, 100); lens.rotation.set(0, i * Math.PI / 12, 0); lens.updateMatrixWorld(); lens.matrixWorldInverse.copy(lens.matrixWorld).invert(); scene.onBeforeRender({ info: { render: {} }, getRenderTarget: () => null }, scene, lens); assert.ok(outer.every(o => !seen(o)), `turned by ${i * 15}°`); }
  scene.userData.aside(false); assert.ok(outer.every(seen), 'and here again for whoever stands in it');
});
