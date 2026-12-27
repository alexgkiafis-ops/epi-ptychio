/* Every lens of the Κάμπος that stands still, on every screen and wherever the train is: nothing of the place may fill the picture within two metres of it. The clock of the station was hung up later, right
   before the lens that shows Μαρίνα getting off, and the user had a blue board over the whole picture (26/12/2026). What stands before a lens is asked of src/engine/sight.js, with every board and every
   sheet that something is written on; people are not asked, for whoever stands right before the lens dissolves (index.js). */
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import * as THREE from 'three';
import { enter } from './kit/place.js';

const { gather } = await import('../src/engine/sight.js'), { still, wide } = await import('../src/engine/shot.js'), { axes } = await import('../src/engine/writing.js'), plain = await import('../src/courses/k25/plain/index.js'), { VIEWS: SIGNAL } = await import('../src/courses/k25/plain/signal.js'), { FOUR, PAPER } = await import('../src/courses/k25/plain/wire.js'), { before } = await import('../src/courses/k25/plain/play.js'), { MAST } = await import('../src/courses/k25/plain/train.js');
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
    g.leave(); await g.back({ mem }); await g.run(.4); sheets(g); g.place.scene.updateMatrixWorld(true); const seen = []; for (const a of Object.values(WHO)) if (a?.model?.root?.visible) { a.model.root.visible = false; seen.push(a.model.root); } for (const t of Object.values(things)) t.group.visible = true;
    for (const { name, view } of all) for (const size of SCREENS) { const n = taken(g.place.scene, view, size); looks++; if (n > MOST) bad.set(`${name}, ${size.join(' × ')}, the train at ${room.train.at}`, `${Math.round(n * 100)} %`); } for (const r of seen) r.visible = true;
  }
  assert.ok(looks > 600, `${looks}`); assert.deepEqual([...bad].map(l => l.join(': ')), []);
});

test('the paper is given inside the row of lamps, on every screen: none of them stands before him, Lena or γιαγιά', () => {
  const LAMP = [30, 9.5], [side, along] = PAPER;
  for (const [w, h] of SCREENS) for (const [v, who] of [[side, [[31.2, 6.9], [32.5, 7.3], [30.4, 6.1]]], [along, [[31.8, 8.2], [32.3, 6.9], [32.6, 9.4]]]]) {
    const o = {}; still(o, v, wide({ fov: w < h ? 90 : 55, aspect: w / h }));
    const flat = Math.cos(o.pitch) * o.reach, x = o.x - Math.sin(o.yaw) * flat, z = o.z - Math.cos(o.yaw) * flat;
    for (const [a, b] of who) { const l = Math.hypot(a - x, b - z), t = ((LAMP[0] - x) * (a - x) + (LAMP[1] - z) * (b - z)) / l, off = Math.abs((LAMP[0] - x) * (b - z) - (LAMP[1] - z) * (a - x)) / l; assert.ok(t < 0 || t > l || off > .5, `${w} × ${h}: ${a}, ${b} is ${off.toFixed(2)} m from the line past the lamp`); }
  }
});

test('«Άναψε πράσινο! Κοιτάξτε, μπαίνει!»: the arm that has turned green is in the picture, below the line of the goal, and so is all of the drawing', () => {
  const ARM = { x: MAST - .42, y: 1 + 5.9, z: 5.6 };
  for (const [w, h] of [[1280, 720], [1920, 1080], [1440, 900], [844, 390], [915, 412], [390, 844]]) {
    const v = SIGNAL.comes(w, h), aspect = w / h, tan = Math.max(Math.tan(55 * Math.PI / 360), Math.min(1, .62 / aspect)), camera = new THREE.PerspectiveCamera(Math.atan(tan) * 360 / Math.PI, aspect, .1, 200), o = {}; still(o, v, wide({ fov: camera.fov, aspect }));
    const flat = Math.cos(o.pitch); camera.position.set(o.x - Math.sin(o.yaw) * flat * o.reach, o.y + Math.sin(o.pitch) * o.reach, o.z - Math.cos(o.yaw) * flat * o.reach); camera.lookAt(o.x, o.y, o.z); camera.updateMatrixWorld(true);
    const on = ({ x, y, z }) => { const p = new THREE.Vector3(x, y, z).project(camera); return [(p.x + 1) / 2 * w, (1 - p.y) / 2 * h]; }, [x, y] = on(ARM); assert.ok(x > 20 && x < w && y > (h > 480 ? 70 : 50) && y < h * .6, `${w} × ${h}: ${x.toFixed()}, ${y.toFixed()}`);
    if (w > h) for (const px of [2.5, 13.5]) { const [a, b] = on({ x: px, y: 1, z: -12.4 }); assert.ok(a > 0 && a < w && b < h, `${w} × ${h}: the loop at ${px} is at ${a.toFixed()}, ${b.toFixed()}`); }
  }
});

test('the yard from above, wherever he stops in it: nothing hangs right before the lens. Beside the platform, under the crane, he keeps his own picture', async () => {
  const g = await enter(plain, { name: 'k25/plain', mem: { ...before('wire'), lena: 2 }, from: 'k25' }), { WHO, things, S } = g.probe; await g.run(1);
  for (const a of Object.values(WHO)) if (a?.model?.root) a.model.root.visible = false; for (const t of Object.values(things)) t.group.visible = true; sheets(g); g.place.scene.updateMatrixWorld(true);
  /* The lens can turn right round and look level across the yard too. Include the backs of the chalk boards. */
  const yard = [...S.wire.probe.yard, S.wire.probe.five], lens = new THREE.Vector3();
  for (const r of S.wire.probe.yard) r.gives('aba');
  sheets(g); g.place.scene.updateMatrixWorld(true);
  for (let z = -5; z > -31; z -= 2) for (let x = 21; x < 50; x += 2) for (let a = 0; a < 6.28; a += Math.PI / 4) for (const pitch of [.12, .62]) {
    const d = 8.6 * Math.cos(pitch); lens.set(x + Math.sin(a) * d, 2.1 + 8.6 * Math.sin(pitch), z + Math.cos(a) * d);
    const who = { x, y: 1, z };
    for (const r of yard) {
      r.clear(lens, who);
      const blocks = gather(r.group, who, lens);
      assert.ok(!blocks(lens.x, lens.y, lens.z, x, 2, z), `${x}, ${z} at ${a}, ${pitch}`);
    }
  }
  const bad = [], tan = Math.tan(55 * Math.PI / 360), aspect = 16 / 9; let from = 0;
  for (let z = 1; z > -30.5; z -= 1.5) for (let x = 21; x < 50; x += 2) {
    g.stand(x, z, Math.PI); S.wire.update?.(1 / 30, 0, { x, y: 1, z }, true); const v = S.wire.view(); if (!v || typeof v === 'function' || v.from) continue; from++;   /* a small line has a lens of its own */
    const sin = Math.sin(v.yaw), cos = Math.cos(v.yaw), up = Math.sin(v.pitch), flat = Math.cos(v.pitch), eye = [g.hero.x - sin * flat * v.reach, 1 + v.up + up * v.reach, g.hero.z - cos * flat * v.reach], [a, b, c] = eye; for (const r of yard) r.clear(lens.set(a, b, c), g.hero); const blocks = gather(g.place.scene, { x: a, y: b - 3, z: c }, { x: a, y: b, z: c });
    let hit = 0, all = 0; for (let i = -6; i <= 6; i++) for (let j = -4; j <= 4; j++) { const p = i / 6.5 * tan * aspect, q = j / 4.5 * tan, d = [sin * flat - cos * p + sin * up * q, -up + flat * q, cos * flat + sin * p + cos * up * q], l = Math.hypot(...d); all++; if (blocks(a, b, c, ...eye.map((e, k) => e + d[k] / l * 3))) hit++; }
    if (hit / all > MOST) bad.push(`${x}, ${z}: ${Math.round(hit / all * 100)} %`);
  }
  assert.ok(from > 100, `${from} places with the picture of the yard`); assert.deepEqual(bad, []);
});
