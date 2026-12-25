/* He sits down with his book and reads it out of his own eyes (src/book/lap.js): how long it takes, that the blank paper of the game lies exactly where the pages are told to
   be, on a computer and on a phone, and that afterwards everything is as it was. How it looks is filmed in a browser. */
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import * as THREE from 'three';

const read = file => readFileSync(new URL(`../${file}`, import.meta.url), 'utf8');
const blank = () => { const c = { width: 1, height: 1 }, g = new Proxy({}, { get: (o, k) => k === 'getImageData' ? (x, y, w, h) => ({ data: new Uint8ClampedArray(w * h * 4) }) : k === 'canvas' ? c : (() => g), set: () => true }); c.getContext = () => g; return c; };
/* Whoever listens for the window gets it: the tests have none. */
const heard = {}, dispatch = type => { for (const f of heard[type] ?? []) f(); };
await import('../src/game/save.js');   /* before there is a document: what he has is kept nowhere here */
globalThis.document ??= { createElement: blank };
globalThis.addEventListener = (type, f) => { (heard[type] ??= []).push(f); }; globalThis.removeEventListener = (type, f) => { heard[type] = (heard[type] ?? []).filter(g => g !== f); };
const { createLap, moves, TIMES } = await import('../src/book/lap.js'), { avatar } = await import('../src/player/avatar.js'), { motor } = await import('../src/player/motor.js'), { box } = await import('../src/engine/physics.js');

/** A screen of w × h, a flat world, and the pigeon in the middle of it with the camera behind him. pages: the rectangle of the paper. */
function stage(w, h, pages) {
  const camera = new THREE.PerspectiveCamera(55, w / h, .1, 160), bird = avatar(), m = motor(0, 0, .6), drawn = [];
  camera.rotation.order = 'YXZ';
  const view = { camera, height: 360, fit() { camera.fov = 55; camera.updateProjectionMatrix(); }, aim(x, y, z, yaw, pitch) { camera.position.set(x, y, z); camera.rotation.set(-pitch, yaw + Math.PI, 0); } };
  const eye = { x: -Math.sin(.6) * 2.4, y: 1.9, z: -Math.cos(.6) * 2.4, yaw: .6, pitch: .25 }, world = { solids: [], floor: 0 };
  view.aim(eye.x, eye.y, eye.z, eye.yaw, eye.pitch); m.body.grounded = true; bird.show(m, 1 / 60);
  const lap = createLap({ view, picture: { getBoundingClientRect: () => ({ left: 0, top: 0, width: w, height: h }) }, avatar: bird });
  let shown = 0;
  const begin = (o = {}) => lap.begin({ world, m, eye, pages: () => pages, show() { shown++; }, ...o });
  /** Runs it at 60 pictures a second until the pages are told to appear. → seconds */
  const until = (stop = () => shown) => { let t = 0; const was = shown; while (t < 9 && !(stop() > was)) { if (lap.step(1 / 60)) drawn.push(t); t += 1 / 60; } return t; };
  /** Where the corners of the blank paper are on the screen: [left, top, right, bottom] in pixels. one: only of the page on the right. */
  const paper = one => {
    const book = bird.root.children.at(-1), xs = [], ys = [], p = new THREE.Vector3();
    bird.root.updateMatrixWorld(true); camera.updateMatrixWorld(true);
    for (const [half, sign] of [[book.children[0], -1], [book.children[1], 1]]) if (sign < 0 || !one) for (const x of [.011, .541]) for (const y of [-.3315, .3315]) {
      half.localToWorld(p.set(sign * x, y, -.0475)).project(camera); xs.push((p.x + 1) / 2 * w); ys.push((1 - p.y) / 2 * h);
    }
    return [Math.min(...xs), Math.min(...ys), Math.max(...xs), Math.max(...ys)];
  };
  return { lap, bird, m, camera, eye, world, begin, until, paper, drawn, get shown() { return shown; } };
}
const near = (got, want, by, what) => got.forEach((v, i) => assert.ok(Math.abs(v - want[i]) <= by, `${what}: ${got.map(v => v.toFixed(1))} and not ${want}`));

test('the moves are those of the animation of the user: he takes it out on his feet, opens it, and only then sits down with his legs apart', () => {
  const stands = moves(TIMES.from), out = moves(2.7), sits = moves(TIMES.reads);
  assert.deepEqual([stands.lift, stands.open, stands.sit], [0, 0, 0]); assert.ok(Math.abs(stands.q.hips - 1.05) < .02, 'he stands, and breathes');
  assert.deepEqual([out.lift, out.front, out.open, out.sit], [1, 1, 1, 0], 'the book is out, before him and open, and he still stands'); assert.ok(out.q.hips > .9);
  assert.ok(sits.q.hips < .3 && sits.sit === 1 && sits.read === 1 && sits.q.splay === 24 && sits.q.feet.every(f => Math.abs(f.z - .72) < 1e-9), JSON.stringify(sits.q));
  assert.ok(TIMES.into > 3.21 && TIMES.into < TIMES.reads, 'the camera goes for his head when he has landed');
});

test('about three seconds the first time, one second later, at once for a key, and half a second back', () => {
  const s = stage(1280, 720, { left: 221, top: 54, width: 838, height: 614, span: 2 });
  assert.equal(s.begin(), true);
  const first = s.until(); assert.ok(first > 2.6 && first < 3.2, `the first time: ${first}`); assert.equal(s.shown, 1);
  assert.equal(s.lap.step(1 / 60), false, 'then the picture stands still');
  let up = false; s.lap.up().then(() => { up = true; });
  let back = 0; while (s.lap.on && back < 2) { s.lap.step(1 / 60); back += 1 / 60; }
  assert.ok(back <= .5, `the way back: ${back}`);
  assert.equal(s.begin(), true); const later = s.until(); assert.ok(later <= 1, `a later time: ${later}`); s.lap.up(); while (s.lap.on) s.lap.step(1 / 60);
  assert.equal(s.begin(), true); for (let i = 0; i < 6; i++) s.lap.step(1 / 60); s.lap.skip(); const skipped = s.until(); assert.ok(skipped <= 1 / 60 + 1e-9, `after a key: ${skipped}`); s.lap.up(); while (s.lap.on) s.lap.step(1 / 60);
  /* less motion wished for: one picture, and none on the way back */
  assert.equal(s.begin({ cut: true }), true); const n = s.drawn.length; assert.ok(s.until() <= 1 / 60 + 1e-9); assert.equal(s.drawn.length, n + 1); s.lap.up(); s.lap.step(1 / 60); assert.equal(s.lap.on, false);
  return Promise.resolve().then(() => assert.equal(up, true, 'whoever waits for the way back is told'));
});

test('the blank paper lies on the rectangle of the pages to the pixel: two pages on a computer, one on a phone held upright or flat', () => {
  for (const [w, h, r] of [[1280, 720, { left: 221, top: 54, width: 838, height: 614, span: 2 }], [1920, 1080, { left: 332, top: 81, width: 1256, height: 920, span: 2 }], [390, 844, { left: 9, top: 122, width: 372, height: 697, span: 1 }], [844, 390, { left: 167, top: 11, width: 510, height: 365, span: 1 }]]) {
    const s = stage(w, h, r); assert.equal(s.begin(), true); s.until();
    near(s.paper(r.span === 1), [r.left, r.top, r.left + r.width, r.top + r.height], 1, `${w} × ${h}`);
    /* out of his own eyes: the camera is in his head, and of him only his legs are drawn */
    assert.ok(s.bird.model.joints.torso.scale.x < .001 && s.bird.model.joints.hipL.scale.x === 1);
    s.lap.up(); while (s.lap.on) s.lap.step(1 / 60);
  }
});

test('until the pages say where they are he sits and reads the blank book, and when the window changes the paper follows', () => {
  let r = null; const s = stage(1280, 720, null), pages = () => r;
  assert.equal(s.lap.begin({ world: s.world, m: s.m, eye: s.eye, pages, show() { r.shown = true; } }), true);
  for (let i = 0; i < 300; i++) s.lap.step(1 / 60);
  assert.ok(s.bird.model.joints.torso.scale.x > .5 && s.bird.model.joints.hips.position.y < .3, 'he sits, seen from outside');
  r = { left: 221, top: 54, width: 838, height: 614, span: 2 }; for (let i = 0; i < 60 && !r.shown; i++) s.lap.step(1 / 60); assert.equal(r.shown, true);
  near(s.paper(), [221, 54, 1059, 668], 1, 'when it came');
  r = { left: 300, top: 80, width: 700, height: 500, span: 2, shown: true }; assert.equal(s.lap.step(1 / 60), false); dispatch('resize'); assert.equal(s.lap.step(1 / 60), true);
  near(s.paper(), [300, 80, 1000, 580], 1, 'after the window changed');
});

test('afterwards he is as he was: his wings, his body, the lens of the game, and no book in the world', () => {
  const s = stage(1280, 720, { left: 221, top: 54, width: 838, height: 614, span: 2 }), j = s.bird.model.joints, kids = s.bird.root.children.length;
  s.begin(); s.until(); assert.equal(s.bird.root.children.length, kids + 1);
  s.lap.up(); while (s.lap.on) s.lap.step(1 / 60);
  assert.equal(s.bird.root.children.length, kids);
  for (const b of [j.wingL, j.wingR, j.torso, j.neck]) assert.deepEqual(b.scale.toArray(), [1, 1, 1]);
  assert.equal(s.camera.fov, 55); near(s.camera.position.toArray(), [s.eye.x, s.eye.y, s.eye.z], 1e-9, 'the camera');
});

test('where he cannot sit he is left as he is: in the air, in the middle of a move, with something on his head, on steps, before a wall', () => {
  const s = stage(1280, 720, null);
  s.m.body.grounded = false; assert.equal(s.begin(), false); s.m.body.grounded = true;
  s.m.doing = { name: 'peck' }; assert.equal(s.begin(), false); s.m.doing = null;
  s.bird.carry(new THREE.Object3D()); assert.equal(s.begin(), false); s.bird.carry(null);
  const x = Math.sin(.6) * .55, z = Math.cos(.6) * .55;
  assert.equal(s.begin({ world: { solids: [box(x - .3, x + .3, z - .3, z + .3, 0, .2)], floor: 0 } }), false, 'a step before him');
  assert.equal(s.begin({ world: { solids: [box(-3, 3, z + .2, z + .6, 0, 3)], floor: 0 } }), false, 'a wall before him');
  assert.equal(s.lap.on, false); assert.equal(s.bird.root.children.length, stage(1280, 720, null).bird.root.children.length, 'and nothing was changed for it');
  assert.equal(s.begin(), true);
});

test('the game stands still for it without its menu, and no drawn wing is left on the pages', () => {
  const main = read('src/main.js'), body = /function read\(o\) \{[\s\S]*?\n  \}/.exec(main)[0];
  assert.doesNotMatch(body, /ui\.menu|ui\.room|[^.\w]pause\(/); assert.match(body, /state = 'read'/);
  assert.doesNotMatch(read('src/book/ingame.js'), /game\.pause\(/);
  assert.match(main, /if \(state === 'read'\) \{ if \(!game\.held && \(lap\.step\(/);
  assert.doesNotMatch(read('src/ui/folio.js') + read('src/ui/folio.css'), /folio-wing|WING/);
  /* the pages are not seen before the blank book lies under them, and they do not slide */
  const css = read('src/ui/folio.css');
  assert.match(css, /#ui\[data-lap=comes\] \.folio\{opacity:0;pointer-events:none\}/); assert.match(css, /#ui\[data-lap\] \.folio-book\{transform:none;transition:none\}/);
});
