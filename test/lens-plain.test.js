/* Every lens of the Κάμπος that stands still, on every screen and wherever the train is: nothing of the place may fill the picture within two metres of it. The clock of the station was hung up later, right
   before the lens that shows Μαρίνα getting off, and the user had a blue board over the whole picture (26/12/2026). What stands before a lens is asked of src/engine/sight.js, with every board and every
   sheet that something is written on; people are not asked, for whoever stands right before the lens dissolves (index.js). */
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import * as THREE from 'three';
import { enter } from './kit/place.js';

const { gather } = await import('../src/engine/sight.js'), { still, wide } = await import('../src/engine/shot.js'), { axes } = await import('../src/engine/writing.js'), plain = await import('../src/courses/k25/plain/index.js'), { VIEWS: SIGNAL } = await import('../src/courses/k25/plain/signal.js'), { FOUR } = await import('../src/courses/k25/plain/wire.js'), { before } = await import('../src/courses/k25/plain/play.js');
const SCREENS = [[1280, 720], [844, 390], [390, 844]], NEAR = 2, MOST = .1, FOLDER = new URL('../src/courses/k25/plain/', import.meta.url);

/** All of them that are written down as numbers, from the files themselves: so one that somebody adds tomorrow is asked too. */
const N = '(-?[\\d.]+)', P = k => `${k}: \\{ x: ${N}, y: ${N}, z: ${N} \\}`, SHOT = new RegExp(`${P('from')}, ${P('at')}(?:, across: ${N})?`, 'g'), written = readdirSync(FOLDER).filter(f => f.endsWith('.js')).flatMap(file => readFileSync(new URL(file, FOLDER), 'utf8').split('\n').flatMap((line, i) => [...line.matchAll(SHOT)].map(m => { const [a, b, c, d, e, f, across] = m.slice(1).map(v => v === undefined ? undefined : Number(v)); return { name: `${file}:${i + 1}`, view: { from: { x: a, y: b, z: c }, at: { x: d, y: e, z: f }, across } }; })));
/** How much of the picture is taken by what is nearer than NEAR. */
function taken(scene, view, [w, h]) {
  const v = typeof view === 'function' ? view(w, h) : view, aspect = w / h, tan = Math.max(Math.tan(55 * Math.PI / 360), Math.min(1, .62 / aspect)), o = {}; still(o, v, wide({ fov: Math.atan(tan) * 360 / Math.PI, aspect }));
  const sin = Math.sin(o.yaw), cos = Math.cos(o.yaw), up = Math.sin(o.pitch), flat = Math.cos(o.pitch), eye = [o.x - sin * flat * o.reach, o.y + up * o.reach, o.z - cos * flat * o.reach], [x, y, z] = eye, blocks = gather(scene, { x, y: y - 3, z }, { x, y, z });
  let hit = 0, all = 0; for (let i = -6; i <= 6; i++) for (let j = -4; j <= 4; j++) { const a = i / 6.5 * tan * aspect, b = j / 4.5 * tan, d = [sin * flat - cos * a + sin * up * b, -up + flat * b, cos * flat + sin * a + cos * up * b], l = Math.hypot(...d); all++; if (blocks(x, y, z, ...eye.map((e, k) => e + d[k] / l * NEAR))) hit++; }
  return hit / all;
}
/** A sheet of paper where something is written, as large as it is. */
function sheets(g) { for (const { at = { x: 0, y: 0, z: 0 }, on, face = 0, look = Math.PI, tilt = 0, w = 1, h = 1, ground } of g.written.splice(0)) { if (!ground) continue; const { right, top, out } = axes(face, look, tilt), m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ side: THREE.DoubleSide })), V = v => Array.isArray(v) ? new THREE.Vector3(...v) : new THREE.Vector3(v.x, v.y, v.z); m.quaternion.setFromRotationMatrix(new THREE.Matrix4().makeBasis(V(right), V(top), V(out))); m.position.set(at.x, at.y, at.z); (on ?? g.place.scene).add(m); } }

test('a board right before a lens is noticed', () => {
  const scene = new THREE.Scene(), b = new THREE.Mesh(new THREE.BoxGeometry(3, 2, .1), new THREE.MeshBasicMaterial()), view = { from: { x: 0, y: 3, z: 6 }, at: { x: 0, y: 2, z: 0 }, across: 5 }; b.position.set(0, 3, 5); scene.add(b); scene.updateMatrixWorld(true); assert.ok(taken(scene, view, SCREENS[0]) > .8); b.position.z = 2; scene.updateMatrixWorld(true); assert.equal(taken(scene, view, SCREENS[0]), 0, 'further away it is only something in the picture');
});

test('nothing of the place fills the picture of a fixed lens of the plain, on any screen, wherever the train stands', async () => {
  const g = await enter(plain, { name: 'k25/plain', mem: { met: true, seen: true }, from: 'k25' }), { room, WHO, S, things } = g.probe, V = room.views; assert.ok(written.length > 30, `${written.length} of them`);
  const all = [...written, ...Object.entries({ far: V.far, eye: V.eye, crane: V.crane, judge: SIGNAL.judge, comes: SIGNAL.comes, FOUR }).map(([name, view]) => ({ name, view })), ...S.wire.probe.desks.map((view, i) => ({ name: `the telegraph ${i}`, view })), ...S.wire.probe.views.map((view, i) => ({ name: `the small line ${i}`, view }))];
  const bad = new Map(); let looks = 0;
  for (const mem of [{ met: true, seen: true }, before('wire'), { ...before('exit'), red: true, copied: true }, { ...before('switch'), atSwitch: true }, before('silo')]) {
    await g.back({ mem }); await g.run(.4); sheets(g); g.place.scene.updateMatrixWorld(true); const seen = []; for (const a of Object.values(WHO)) if (a?.model?.root?.visible) { a.model.root.visible = false; seen.push(a.model.root); } for (const t of Object.values(things)) t.group.visible = true;
    for (const { name, view } of all) for (const size of SCREENS) { const n = taken(g.place.scene, view, size); looks++; if (n > MOST) bad.set(`${name}, ${size.join(' × ')}, the train at ${room.train.at}`, `${Math.round(n * 100)} %`); } for (const r of seen) r.visible = true;
  }
  assert.ok(looks > 600, `${looks}`); assert.deepEqual([...bad].map(l => l.join(': ')), []);
});
