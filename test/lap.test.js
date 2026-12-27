/* He takes the book out, sits down and reads, and gets up again (src/book/lap.js). It is the film that the user approved (26/12/2026) and asked back three times («it was better how it moved before», «lets keep the
   original movement we had», «restore the old way we view the book, even if its looking at the floor»), so its own numbers stand here: THERE and BACK
   were taken from the scene of Codex, frame by frame. Then what only the game needs: that the paper lies on the pages to the pixel, on a computer and on a phone, that it can be cut short, that it waits for the pages, that behind the pages lies the ground and nothing moves there, and that afterwards everything is as it was. What the others see of a reader:
   test/reader.test.js. */
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import * as THREE from 'three';
import { LINES } from '../src/config.js';
import { fit } from '../src/engine/view.js';

const read = file => readFileSync(new URL(`../${file}`, import.meta.url), 'utf8');
const blank = () => { const c = { width: 1, height: 1 }, g = new Proxy({}, { get: (o, k) => k === 'getImageData' ? (x, y, w, h) => ({ data: new Uint8ClampedArray(w * h * 4) }) : k === 'canvas' ? c : (() => g), set: () => true }); c.getContext = () => g; return c; };
/* Whoever listens for the window gets it: the tests have none. */
const heard = {}, dispatch = type => { for (const f of heard[type] ?? []) f(); };
await import('../src/game/save.js');   /* before there is a document: what he has is kept nowhere here */
globalThis.document ??= { createElement: blank };
globalThis.addEventListener = (type, f) => { (heard[type] ??= []).push(f); }; globalThis.removeEventListener = (type, f) => { heard[type] = (heard[type] ?? []).filter(g => g !== f); };
const { createLap, level, settles, stands, TIMES } = await import('../src/book/lap.js'), { avatar } = await import('../src/player/avatar.js'), { motor } = await import('../src/player/motor.js'), { box } = await import('../src/engine/physics.js');

/* [frame (a twenty-fourth of a second of the film), the lens, which way it looks, how wide (degrees), the book: where, how it is turned, how large, how far each half is turned in, then of the
   pigeon: how high his hips are, and how his left wing, his right knee and his neck are turned]. Lengths in his own measure, he looks along +Z. */
const THERE = [[40, [4.3616, 2.1837, 4.2071], [-.7138, -.1692, -.6796], 29, [.6394, 1.5866, .1105], [.1262, -.5267, .0346, .8399], 1, 1.47, 1.0226, [-.0203, -.1608, .6434, .7482], [.4296, 0, 0, .903], [-.0042, .1175, .0183, .9929]],
  [46, [4.3616, 2.1837, 4.2071], [-.7138, -.1692, -.6796], 29, [.0465, 1.5338, .7035], [.1466, -.5211, -.0038, .8408], 1, 1.47, 1.037, [-.6861, -.0341, .1363, .7138], [.3972, 0, 0, .9177], [-.0276, .0061, .0008, .9996]],
  [52, [4.3616, 2.1837, 4.2071], [-.7138, -.1692, -.6796], 29, [-.1297, 1.513, .8829], [.151, -.3712, .0613, .9142], 1, 1.1019, 1.043, [-.7275, .002, -.0081, .686], [.3828, 0, 0, .9238], [.0103, 0, 0, 1.0]],
  [60, [4.3616, 2.1837, 4.2071], [-.7138, -.1692, -.6796], 29, [-.0048, 1.5256, .7646], [.2487, -.014, .0036, .9685], 1, .3396, 1.0556, [-.6244, -.0241, .0965, .7747], [.3498, 0, 0, .9368], [.0952, 0, 0, .9955]],
  [68, [4.609, 2.1823, 3.8525], [-.7602, -.1723, -.6264], 29, [0, 1.4683, .76], [.2543, 0, 0, .9671], 1, .31, .9983, [-.6454, -.026, .104, .7562], [.4782, 0, 0, .8782], [.0492, 0, 0, .9988]],
  [74, [4.9249, 2.5928, 2.8998], [-.8355, -.2629, -.4826], 29.0, [0, 1.2534, .5997], [.2497, 0, 0, .9683], 1, .31, .7134, [-.6174, -.0224, .0896, .7812], [.5995, 0, 0, .8004], [.0328, 0, 0, .9995]],
  [80, [4.6398, 3.3006, 1.481], [-.859, -.4454, -.2525], 29.769, [0, .6592, .54], [.2777, 0, 0, .9607], 1, .31, .2792, [-.5219, -.0184, .0735, .8496], [.2712, 0, 0, .9625], [.1887, .0017, -.0088, .982]],
  [90, [2.4619, 3.6993, -.1141], [-.6285, -.766, .1349], 33.633, [0, .5752, .548], [.3099, 0, 0, .9508], 1, .2692, .2303, [-.4919, -.0178, .071, .8676], [.2765, 0, 0, .961], [.2314, -.0384, -.0091, .972]],
  [100, [.7566, 2.872, -.003], [-.3093, -.907, .2858], 39.224, [0, .5769, .5765], [.4022, 0, 0, .9156], 1, .1791, .247, [-.4551, -.0177, .0707, .8875], [.2721, 0, 0, .9623], [.3379, .0434, .0156, .94]],
  [110, [.191, 1.8564, .1958], [-.1389, -.9173, .3731], 44.807, [0, .5549, .6117], [.4705, 0, 0, .8824], 1, .0796, .2497, [-.4083, -.0143, .0573, .911], [.2713, 0, 0, .9625], [.3271, .1063, .0371, .9383]],
  [126, [0, 1.351, .2272], [0, -.8912, .4536], 49.4, [0, .54, .64], [.5227, 0, 0, .8525], 1, 0, .228, [-.3748, -.0103, .041, .9262], [.277, 0, 0, .9609], [.2904, 0, 0, .9569]]];
const BACK = [[1, [.0017, 1.3523, .2285], [-.0019, -.8914, .4532], 49.343, [0, .54, .6399], [.5225, 0, 0, .8527], 1, .0003, .2281, [-.3749, -.0103, .0411, .9261], [.277, 0, 0, .9609], [.2312, .0594, .0141, .971]],
  [10, [.191, 1.8551, .1939], [-.1389, -.9173, .3731], 44.807, [0, .5533, .6098], [.4654, 0, 0, .8851], 1, .0852, .24, [-.4122, -.0144, .0575, .9092], [.2741, 0, 0, .9617], [.2499, .0591, .0153, .9663]],
  [20, [1.5999, 3.4698, -.1829], [-.4853, -.8461, .2205], 35.759, [0, .58, .5528], [.3575, 0, 0, .9339], 1, .2459, .252, [-.4792, -.0187, .0747, .8743], [.2706, 0, 0, .9627], [.2687, .0588, .0164, .9613]],
  [30, [4.8475, 2.8432, 1.9754], [-.8625, -.378, -.3364], 29.356, [-.0619, .6078, .5939], [.2331, -.1779, .0434, .955], 1, .6882, .24, [-.5926, -.0099, .0396, .8045], [.2741, 0, 0, .9617], [.1698, .0286, .0049, .985]],
  [38, [4.4605, 1.7524, 4.0891], [-.731, -.1692, -.6611], 29, [-.1899, .6525, .8172], [.1036, -.5312, .0656, .8384], 1, 1.4695, .2163, [-.7333, .0133, -.0534, .6777], [.823, 0, 0, .5681], [.0106, 0, 0, .9999]],
  [46, [4.3616, 1.8675, 4.2071], [-.7138, -.1692, -.6796], 29, [-.19, .8435, 1.0304], [.1058, -.5312, .0671, .8379], 1, 1.47, .347, [-.8365, .0186, -.0745, .5425], [.9792, 0, 0, .2031], [-.0536, 0, 0, .9986]],
  [54, [4.3616, 2.1135, 4.2071], [-.7138, -.1692, -.6796], 29, [-.19, 1.4449, .966], [.1132, -.5306, .0717, .837], 1, 1.47, .9709, [-.739, .012, -.0482, .6718], [.5264, 0, 0, .8502], [-.0087, 0, 0, 1.0]],
  [62, [4.3616, 2.1837, 4.2071], [-.7138, -.1692, -.6796], 29, [-.1182, 1.5383, .8681], [.129, -.5273, .0517, .8383], 1, 1.47, 1.0601, [-.7316, .0036, -.0144, .6816], [.3373, 0, 0, .9414], [.0122, .1062, .004, .9943]],
  [70, [4.3616, 2.1837, 4.2071], [-.7138, -.1692, -.6796], 29, [.6412, 1.5773, .1088], [.1332, -.5254, .0317, .8397], 1, 1.47, 1.013, [-.074, -.1659, .6637, .7256], [.4495, 0, 0, .8933], [.0358, .3205, .0412, .9457]]];

/* What held.css makes of 1280 × 720: two pages. And one page beside the world, on a phone on its side. */
const PC = { left: 134, top: 70, width: 1012, height: 572, span: 2, lay: 'two' }, LAP = { left: 41, top: 68, width: 494, height: 577, span: 1, side: 0, lay: 'low' };
/** A screen of w × h, a flat world, and the pigeon in the middle of it with the camera behind him. pages: the rectangle of the paper. */
function stage(w, h, pages, dpr) {
  const camera = new THREE.PerspectiveCamera(w < h ? 90 : 55, w / h, .1, 160), bird = avatar(), m = motor(0, 0, .6), drawn = [], cleared = [];
  camera.rotation.order = 'YXZ';
  const view = { camera, height: 360, width: 640, renderer: { capabilities: { getMaxAnisotropy: () => 8 }, setRenderTarget: t => cleared.push(!!t), render() {} }, draw() {}, fit() { camera.fov = 55; camera.updateProjectionMatrix(); }, aim(x, y, z, yaw, pitch) { camera.position.set(x, y, z); camera.rotation.set(-pitch, yaw + Math.PI, 0); } };
  if (dpr) { view.lines = LINES.every; view.fit = () => fit(view, w * dpr, h * dpr, dpr); view.fit(); }
  const eye = { x: -Math.sin(.6) * 2.4, y: 1.9, z: -Math.cos(.6) * 2.4, yaw: .6, pitch: .25 }, world = { solids: [], floor: 0 };
  view.aim(eye.x, eye.y, eye.z, eye.yaw, eye.pitch); m.body.grounded = true; bird.enter(new THREE.Scene()); bird.show(m, 1 / 60);
  const lap = createLap({ view, picture: { getBoundingClientRect: () => ({ left: 0, top: 0, width: w, height: h }) }, avatar: bird }), rig = bird.model;
  let shown = 0;
  const begin = (o = {}) => lap.begin({ world, m, eye, pages: () => pages, show() { shown++; }, ...o });
  /** Runs it at 60 pictures a second until the pages are told to appear, or until he is on his feet again. → seconds */
  const until = (stop = () => shown) => { let t = 0; const was = shown; while (t < 9 && !(stop() > was)) { if (lap.step(1 / 60)) drawn.push(t); t += 1 / 60; } return t; };
  const back = canvas => { lap.up(canvas); let t = 0; while (lap.on && t < 9) { lap.step(1 / 60); t += 1 / 60; } return t; };
  const book = () => rig.root.children.find(c => c.rotation.order === 'YXZ' && c.children.length === 5);
  /** Where the corners of the paper are on the screen: [left, top, right, bottom] in pixels. sides: of the left page (1), of the right one (0), or of both. */
  const paper = (...sides) => {
    const xs = [], ys = [], p = new THREE.Vector3(); rig.root.updateMatrixWorld(true); camera.updateMatrixWorld(true);
    for (const i of sides) { const face = book().children[i].children.find(c => c.geometry?.type === 'PlaneGeometry'); for (const x of [-.275, .275]) for (const y of [-.352, .352]) { face.localToWorld(p.set(x, y, 0)).project(camera); xs.push((p.x + 1) / 2 * w); ys.push((1 - p.y) / 2 * h); } }
    return [Math.min(...xs), Math.min(...ys), Math.max(...xs), Math.max(...ys)];
  };
  /** The moment as the scene of Codex would tell it. */
  const now = () => {
    rig.root.updateMatrixWorld(true); camera.updateMatrixWorld(true); const inv = rig.root.matrixWorld.clone().invert(), b = book(), j = rig.joints;
    return [camera.position.clone().applyMatrix4(inv).toArray(), camera.getWorldDirection(new THREE.Vector3()).transformDirection(inv).toArray(), [camera.fov], b.position.toArray(), b.quaternion.toArray(), [b.scale.x], [b.children[1].rotation.y], [j.hips.position.y], j.wingL.quaternion.toArray(), j.kneeR.quaternion.toArray(), j.neck.quaternion.toArray()];
  };
  return { lap, bird, rig, m, camera, eye, world, view, begin, until, back, paper, now, book, drawn, cleared, get shown() { return shown; } };
}
const near = (got, want, by, what) => got.forEach((v, i) => assert.ok(Math.abs(v - want[i]) <= by, `${what}: ${got.map(v => v.toFixed(4))} and not ${want}`));
const NAMES = ['the lens', 'which way it looks', 'how wide it is', 'the book', 'how the book is turned', 'its size', 'its halves', 'his hips', 'his left wing', 'his right knee', 'his neck'];
/** Both ways of writing the same turn. */
const turned = (got, want) => got.reduce((n, v, i) => n + v * want[i], 0) < 0 ? got.map(v => -v) : got;
const same = (s, [frame, ...his], loose) => s.now().forEach((v, i) => { const want = [his[i]].flat(); near(v.length === 4 ? turned(v, want) : v, want, i in loose ? loose[i] : .0006, `${NAMES[i]}, frame ${frame}`); });

const wrap = a => Math.atan2(Math.sin(a), Math.cos(a)), scene = new THREE.Scene();
/** Until the pages have covered the paper, and he and the book are gone from behind them. */
const settle = s => { for (let i = 0; i < 40 && !s.lap.clean; i++) { s.lap.step(1 / 60); s.lap.draw(scene); } assert.ok(s.lap.clean); };

test('it is the film that the user approved, number for number, there and back', () => {
  const s = stage(1280, 720, PC); s.begin();
  /* In the last second the lens is made for the pages of this screen, and not for those of the film: half a degree, and what hangs on it. The wings hold the book, which is a hair less high. */
  const zoom = { 0: .006, 2: .5, 8: .002 }; let i = 0;
  for (const row of THERE) { while (i < row[0]) { s.lap.step(1 / 30); i++; } if (row[0] < 126) same(s, row, row[0] > 73 ? zoom : {}); }
  s.lap.step(1 / 30); assert.equal(s.shown, 1); same(s, THERE.at(-1), zoom);
  s.lap.up(); i = 0;
  for (const row of BACK) { while (i < row[0]) { s.lap.step(1 / 30); i++; } same(s, row, row[0] < 33 ? zoom : {}); }
});

test('it takes as long as the film, and then it stands still; any time later the same; a key ends it at once, there and back; and whoever wants less motion sees nothing move', async () => {
  const s = stage(1280, 720, PC), secs = TIMES.top / TIMES.pace, home = TIMES.home / TIMES.pace; assert.ok(Math.abs(secs - 4.2) < 1e-9 && home < 3.7);
  assert.equal(s.begin(), true); assert.equal(s.lap.going, true); const first = s.until(); assert.ok(Math.abs(first - secs) < .04, `there: ${first}`); assert.equal(s.lap.going, false);
  /* the pages come over it, then the book itself is taken away behind them, and after that nothing is drawn */
  assert.equal(s.lap.step(1 / 60), false); assert.equal(s.book().visible, true); let n = 0; for (let i = 0; i < 60; i++) if (s.lap.step(1 / 60)) { n++; s.lap.draw(scene); } assert.equal(n, 1); assert.equal(s.book().visible, false);
  let up = false; const kept = s.lap.up().then(() => { up = true; }); assert.equal(s.lap.going, true); s.lap.step(1 / 60); assert.equal(s.book().visible, true); let t = 0; while (s.lap.on) { s.lap.step(1 / 60); t += 1 / 60; } assert.ok(Math.abs(t - home) < .04, `back: ${t}`); await kept; assert.ok(up, 'whoever waits for him is told');
  s.begin(); assert.ok(Math.abs(s.until() - first) < .02, 'the second time'); s.lap.up(); s.lap.step(1 / 60); s.lap.skip(); s.lap.step(1 / 60); assert.equal(s.lap.on, false, 'a key on the way back');
  s.begin(); for (let i = 0; i < 6; i++) s.lap.step(1 / 60); s.lap.skip(); assert.ok(s.until() <= 1 / 60 + 1e-9, 'a key on the way there'); s.back();
  assert.equal(s.begin({ cut: true }), true); const pictures = s.drawn.length; assert.ok(s.until() <= 1 / 60 + 1e-9); assert.equal(s.drawn.length, pictures + 1); s.lap.up(); s.lap.step(1 / 60); assert.equal(s.lap.on, false);
});

test('behind the pages lies the ground, as it always did: the lens stays where the film ended, he and the book go, and after that nothing is drawn. Shut, and the last picture of the film is there in the same moment', () => {
  for (const [w, h, lay, left, top, width, height] of [[1280,720,'two',134,70,1012,572], [1853,924,'two',375.5,70,1102,776], [2560,1440,'two',729,321,1102,790], [844,390,'low',105,50,508,312], [390,844,'band',24.7,211,340.6,558]]) {
    const s = stage(w, h, { left, top, width, height, span: lay === 'two' ? 2 : 1, side: 0, lay }), c = s.camera, name = `${w} × ${h}`, sides = width > height ? [0, 1] : [1];   /* one page that is wider than high lies across the whole book */
    s.begin(); s.until(); near(s.paper(...sides), [left, top, left + width, top + height], .05, name); assert.ok(-c.rotation.x > 1, 'the film ends over the pages'); const end = [...c.position.toArray(), ...c.quaternion.toArray(), c.fov];
    settle(s); assert.ok(!s.book().visible && s.rig.body.layers.mask === 0, name); near([...c.position.toArray(), ...c.quaternion.toArray(), c.fov], end, 1e-9, `${name}: it looks where it looked`);
    let n = 0; s.view.draw = () => { n++; }; for (let i = 0; i < 300; i++) if (s.lap.step(1 / 60)) n++; assert.equal(n, 0, 'nothing is drawn while he reads');
    s.lap.up(); assert.equal(n, 1, 'and one picture at the moment he shuts it'); near(s.paper(...sides), [left, top, left + width, top + height], .05, `${name}, as he shuts it`); near([...c.position.toArray(), c.fov], [...end.slice(0, 3), end.at(-1)], 1e-6, name); assert.ok(s.book().visible); while (s.lap.on) s.lap.step(1 / 30);
  }
});

test('the paper lies on the pages to the pixel: two on a computer, one on a phone held upright, and one that is wider than high across the whole book', () => {
  for (const [w, h, r, sides] of [[1280, 720, PC, [0, 1]], [1920, 1080, { left: 409, top: 141, width: 1102, height: 790, span: 2 }, [0, 1]], [390, 844, { left: 24.7, top: 68, width: 340.6, height: 701, span: 1, side: 0 }, [1]], [390, 844, { left: 24.7, top: 68, width: 340.6, height: 701, span: 1, side: 1 }, [0]],
    [844, 390, { left: 105.8, top: 50, width: 632.3, height: 312, span: 1, side: 0 }, [0, 1]], [2560, 1080, { left: 700, top: 90, width: 1140, height: 820, span: 2 }, [0, 1]],
    [1120, 630, { ...PC, left: 54, top: 29 }, [0, 1]], [2560, 1440, { ...PC, left: 774, top: 434 }, [0, 1]], [3840, 2160, { ...PC, left: 1414, top: 794 }, [0, 1]]]) {
    const s = stage(w, h, r, Math.min(w, h) === 390 ? 3 : 1); assert.equal(s.begin(), true); s.until(); near(s.paper(...sides), [r.left, r.top, r.left + r.width, r.top + r.height], .05, `${w} × ${h}`); s.back();
  }
});

test('the picture of the pages lies on the halves as in a book: the left page on his left, and a page alone has a bare one beside it', () => {
  const s = stage(1280, 720, PC), canvas = blank(), maps = () => s.book().children.slice(0, 2).map(h => h.children.find(c => c.geometry?.type === 'PlaneGeometry').material.map);
  s.begin(); s.lap.step(1 / 60); const bare = maps(); assert.notEqual(bare[0].image, canvas, 'until it comes the paper is bare');
  s.lap.paint(canvas); s.until(); assert.deepEqual(maps().map(t => [t.image === canvas, t.offset.x, t.repeat.x]), [[true, .5, .5], [true, 0, .5]]); s.back();
  const phone = stage(390, 844, { left: 24, top: 68, width: 341, height: 701, span: 1, side: 1 }), one = () => phone.book().children.slice(0, 2).map(h => h.children.find(c => c.geometry?.type === 'PlaneGeometry').material.map);
  phone.begin(); phone.lap.paint(canvas); phone.until(); assert.deepEqual(one().map(t => [t.image === canvas, t.offset.x, t.repeat.x]), [[true, 0, 1], [false, 0, .5]]);
});

test('he fades before the lens is over the pages, is not there while one reads, and comes back', () => {
  const s = stage(1280, 720, PC), layer = () => s.rig.body.layers.mask + s.rig.line.layers.mask; let mixed = 0; s.begin();
  while (!s.shown) { s.lap.step(1 / 30); s.lap.draw(scene); mixed = s.cleared.length; } assert.equal(layer(), 0); assert.ok(mixed > 16, 'for some pictures there are two of them, one with him and one without');
  settle(s); assert.equal(layer(), 0); s.lap.up(); for (let i = 0; i < 60; i++) { s.lap.step(1 / 30); s.lap.draw(scene); } assert.equal(layer(), 2);
  /* By his layer: before each picture the coast says of everybody whether he is near enough to be seen, and used to bring him back. */
  assert.match(read('src/courses/k25/coast/index.js'), /b\.visible = d < 76 \* z/); assert.doesNotMatch(read('src/book/lap.js'), /(body|line)\.visible/);
});

test('until the pages say where they are he sits and goes on reading, and when the window changes the lens follows them', () => {
  let r = null, shown = 0; const s = stage(1280, 720, null);
  assert.equal(s.lap.begin({ world: s.world, m: s.m, eye: s.eye, pages: () => r, show() { shown++; } }), true);
  for (let i = 0; i < 360; i++) s.lap.step(1 / 60); assert.ok(s.rig.joints.hips.position.y < .3 && s.rig.body.layers.mask === 1 && !shown, 'he sits, seen from outside');
  r = PC; for (let i = 0; i < 180 && !shown; i++) s.lap.step(1 / 60); assert.equal(shown, 1); near(s.paper(0, 1), [134, 70, 1146, 642], .05, 'when they came');
  r = { left: 300, top: 80, width: 700, height: 500, span: 2 }; dispatch('resize'); assert.equal(s.lap.step(1 / 60), true);
  near(s.paper(0, 1), [300, 80, 1000, 580], .05, 'after the window has changed');
});

test('afterwards he is as he was: his wings, his body, his place, the lens of the game, and no book in the world', () => {
  const s = stage(1280, 720, PC), j = s.rig.joints, kids = s.rig.root.children.length, at = s.rig.root.position.toArray(); s.m.act = 'run'; s.m.body.vx = 3; s.begin(); assert.ok(s.m.act === 'idle' && s.m.body.vx === 0, 'he does not run on when he has put it away');
  s.until(); assert.ok(s.rig.root.children.length > kids); s.back(); assert.equal(s.rig.root.children.length, kids);
  for (const b of [j.wingL, j.wingR]) assert.deepEqual(b.scale.toArray(), [1, 1, 1]);
  assert.deepEqual([s.camera.fov, s.camera.near], [55, .1]); near(s.camera.position.toArray(), [s.eye.x, s.eye.y, s.eye.z], 1e-9, 'the camera'); near(s.rig.root.position.toArray(), at, 1e-9, 'he'); assert.equal(s.rig.body.layers.mask, 1);
  /* Called back before he sat (the book could not be fetched): he is on his feet soon, and the lens is where it was. */
  s.begin(); for (let i = 0; i < 60; i++) s.lap.step(1 / 60); assert.ok(s.back() < 1.3); near(s.camera.position.toArray(), [s.eye.x, s.eye.y, s.eye.z], 1e-9, 'the camera, called back');
});

test('something in the way of the lens: it stands on his other side, and where it has to come near he stays as large as he is', () => {
  const tall = (s, k) => { const p = new THREE.Vector3(), y = h => s.rig.root.localToWorld(p.set(0, h, 0)).project(s.camera).y; s.camera.updateMatrixWorld(true); return (y(2) - y(0)) / 2 * k; };
  const s = stage(1280, 720, PC); s.begin(); for (let i = 0; i < 80; i++) s.lap.step(1 / 60); const free = tall(s, 720), side = Math.sign(s.now()[0][0]); assert.equal(side, 1); s.back();
  const at = (a, d) => { const x = Math.sin(.6 + a) * d, z = Math.cos(.6 + a) * d; return box(x - .3, x + .3, z - .3, z + .3, 0, 4); };
  /* a tree: the camera of the game goes through it, and still it would stand before him */
  s.begin({ world: { solids: [{ ...at(.81, 2), cam: false }], floor: 0 } }); for (let i = 0; i < 80; i++) s.lap.step(1 / 60); assert.equal(Math.sign(s.now()[0][0]), -1); s.back();
  s.begin({ world: { solids: [at(.81, 2.4), at(-.81, 2.2)], floor: 0 } }); for (let i = 0; i < 80; i++) s.lap.step(1 / 60); const near0 = tall(s, 720); assert.ok(s.camera.position.length() < 2.6 && Math.abs(near0 / free - 1) < .12, `${near0.toFixed(0)} and not ${free.toFixed(0)} pixels`); s.back();
});

test('where he cannot sit he is left as he is: in the air, in the middle of a move, with something on his head, on steps, before a wall', () => {
  const s = stage(1280, 720, null), kids = s.rig.root.children.length;
  s.m.body.grounded = false; assert.equal(s.begin(), false); s.m.body.grounded = true;
  s.m.doing = { name: 'peck' }; assert.equal(s.begin(), false); s.m.doing = null;
  s.bird.carry(new THREE.Object3D()); assert.equal(s.begin(), false); s.bird.carry(null);
  const x = Math.sin(.6) * .55, z = Math.cos(.6) * .55;
  assert.equal(s.begin({ world: { solids: [box(x - .3, x + .3, z - .3, z + .3, 0, .2)], floor: 0 } }), false, 'a step before him');
  assert.equal(s.begin({ world: { solids: [box(-3, 3, z + .2, z + .6, 0, 3)], floor: 0 } }), false, 'a wall before him');
  /* a slope: up it his legs would be in the ground, across it and down it they are not. And at an edge they hang down */
  const hill = { solids: [], floor: 0, ground: (x, z) => .2 * (x * Math.sin(.6) + z * Math.cos(.6)) }; s.m.body.y = s.m.body.ground = 0; assert.equal(level(hill, s.m), false, 'up a slope'); for (const by of [Math.PI / 2, Math.PI]) assert.ok(level(hill, { ...s.m, yaw: .6 + by }), 'across it, or down');
  assert.equal(settles({ solids: [], floor: 0 }, s.m), 0); assert.ok(Math.abs(settles(hill, s.m)) > .3 && level(hill, { ...s.m, yaw: s.m.yaw + settles(hill, s.m) }), 'so on a slope he turns as far as he has to, and sits'); assert.equal(settles({ solids: [box(-.6, .6, -.6, .6, .3, 3)], floor: 0 }, s.m), null);
  const edge = { solids: [box(-3, 3, -3, 3, 0, 2)], floor: 0 }, sits = { ...s.m, yaw: 0, body: { ...s.m.body, x: 0, y: 2, ground: 2, z: 2.6 } }; assert.ok(level(edge, sits), 'at the edge of a roof'); assert.equal(level(edge, { ...sits, body: { ...sits.body, z: 2.9 } }), false, 'not half over it');
  assert.equal(s.lap.on, false); assert.equal(s.rig.root.children.length, kids, 'and nothing was changed for it'); assert.equal(s.begin(), true);
});

test('the story waits without its menu and nobody can shove a reader', () => {
  const main = read('src/main.js'), body = /function read\(o\) \{[\s\S]*?\n  \}/.exec(main)[0], reads = /function reads\(dt\) \{[\s\S]*?\n  \}/.exec(main)[0];
  assert.doesNotMatch(body, /ui\.menu|ui\.room|[^.\w]pause\(/); assert.match(body, /state = 'read'/); assert.doesNotMatch(read('src/book/ingame.js'), /game\.pause\(/);
  /* Out of the menu and the notebook too («the animation should play when I select the book from the menu too»): they go by themselves, and every press on the book, wherever it stands, is the same. */
  assert.match(body, /if \(state === 'menu'\) \{ direct = false; ui\.play\(\); \}/); const ui = read('src/ui/ui.js'); assert.equal(ui.match(/on\.vivlio\?\.\(\)/g).length, 2); assert.doesNotMatch(ui + read('src/book/ingame.js'), /fromMenu/);
  assert.match(main, /free: free && state === 'play', still: state !== 'play' && !lap.on/); assert.match(reads, /lives\(r.elapsed\)/); assert.doesNotMatch(reads, /place\.update|stage|play\(/);
  for (const [file, what] of [['src/courses/k25/coast/index.js', /alive\(dt, time, who\) \{ room\.update\(dt, time, who\); hers\.alive\(dt, who\); \}/], ['src/world/spots.js', /alive\(dt, time, who\) \{ yard\.update\(dt, time, who\); \}/], ['src/courses/k25/class/index.js', /alive\(dt, time, who\) \{ sits\(time, who\); \}/]]) assert.match(read(file), what, file);
});

test('he stays on the seat for the whole film and gives the game its lens back', () => {
  for (const name of ['seat', 'sat']) {
    const s = stage(1280, 720, LAP), { rig, bird, m, lap, camera } = s;
    const doing = m.doing = { name, part: name === 'seat' ? 1 : 0, pose: 0 };
    for (let i = 0; i < 2; i++) { m.fresh = true; bird.show(m, .1); }   /* past the half pose between acts */
    const kids = rig.root.children.length;
    assert.ok(s.begin({ seated: true }));
    const frame = () => {
      lap.step(1 / 60);
      near([rig.joints.hips.position.y], [.24], .08, 'hips'); assert.ok(rig.root.children.slice(kids + 1).every(o => !o.visible), 'no dust, no dark');
    };
    for (let i = 0; i < 260 && !lap.shown; i++) frame();
    near(s.paper(1), [41, 68, 535, 645], .05, 'the film ends on the pages');
    const end = camera.position.toArray(); settle(s); near(camera.position.toArray(), end, 1e-9, 'and stays there');
    lap.up(); while (lap.on) frame();
    assert.equal(m.doing, doing); assert.ok(bird.shadow.visible);
    near(camera.position.toArray(), [s.eye.x, s.eye.y, s.eye.z], 1e-9, 'the game');
  }
});

test('a right page alone lies where it should, also on a bench against a wall', () => {
  const s = stage(1280, 720, { ...LAP, side: 1 });
  s.m.doing = { name: 'seat', part: 1, pose: 0 }; s.m.yaw = s.rig.root.rotation.y = 0;
  s.world.solids.push(box(-1, -.35, -6, 6, -1, 4));
  assert.ok(s.begin({ seated: true, eye: { ...s.eye, x: 0, z: -3, yaw: 0 } })); s.until(); near(s.paper(0), [41, 68, 535, 645], .05, 'right page at the wall');
  settle(s); s.back();
});

test('the book, the style sheet and the player agree on one page or two, and a leaf that fits stays without a bar', () => {
  const held = read('src/book/held.js'), rule = '(max-width: 979px), (max-height: 549px)';
  for (const s of [held, read('src/book/held.css'), read('tools/play/book.mjs')]) assert.ok(s.includes(rule));
  const lay = Function('return ' + held.match(/const lay = (.*);/)[1])();
  for (const [w, h, how] of [[1280,720,'two'], [1366,650,'two'], [1853,924,'two'], [2560,1440,'two'], [980,550,'two'], [979,800,'band'], [844,390,'low'], [390,844,'band']]) assert.equal(lay(w, h), how);
  /* the strip of an upright phone that is left for who is there and what they write */
  const strip = read('src/book/held.css').match(/\[data-lay=band\]\{padding-top:calc\((\d+)vh /)[1]; assert.ok(read('src/ui/bookcard.css').includes(`calc(${strip}vh - `));
  const copied = Function('XMLSerializer', 'return ' + read('src/book/picture.js').match(/function copied[\s\S]*?\n}/)[0])(class { serializeToString(c) { return c; } });
  const pages = [300, 290].map(clientWidth => ({ matches: q => q === '.scroll', clientWidth, offsetWidth: 300 })), copy = pages.map(() => ({ style: {} }));
  copied({ querySelector: () => ({ querySelectorAll: () => pages, cloneNode: () => ({ querySelectorAll: () => copy, querySelector() {} }) }) });
  assert.deepEqual(copy.map(e => e.style.overflowY), ['hidden', 'scroll']);
});

test('a picture left waiting for idle time cannot start while he turns the next leaf', async t => {
  const { createPicture } = await import('../src/book/picture.js'), before = globalThis.window, pending = new Set();
  t.mock.timers.enable({ apis: ['setTimeout'] });
  globalThis.window = { requestIdleCallback: f => { pending.add(f); return f; }, cancelIdleCallback: f => pending.delete(f) };
  try {
    const picture = createPicture({});
    picture.stale(); t.mock.timers.tick(700); assert.equal(pending.size, 1);
    picture.defer(); t.mock.timers.tick(400); assert.equal(pending.size, 0);
    picture.stale(); t.mock.timers.tick(700); assert.equal(pending.size, 1);
    picture.stop(); assert.equal(pending.size, 0);
  } finally { if (before) globalThis.window = before; else delete globalThis.window; }
});

/* Only the part of main that holds the film. Nothing here needs a WebGL renderer, the keyboard, the story or the network. */
function reading(s, trip) {
  const ticks = [], reports = [], noop = () => {}, fail = () => assert.fail('the story ran');
  const here = { place: { world: s.world, update: fail, alive: dt => ticks.push(dt) }, actors: [] };
  const env = {
    here, trip, state: 'play', hero: { doing: 'seat' }, m: s.m, pigeon: s.bird, lap: s.lap, who: {}, lens: { eye: s.eye },
    progress: { kept: noop }, input: { clear: noop, unlock: noop }, audio: { reads: noop, listen: noop },
    stage: {}, calm: {}, val: v => typeof v === 'function' ? v() : v, PIGEON_SCALE: .72,
    feel: noop, companyAside: noop, level, settles,
    picture: { style: {} }, game: { time: 0 }, view: s.view, dirty: false, ui: { place: noop }, beside: { step: noop },
    online: { tell: (m, data) => reports.push([m.doing.name, data]) }, others: noop, fault: fail, free: true
  };
  const main = read('src/main.js'), part = name => main.match(new RegExp('  function ' + name + '\\([^]*?\\n  }'))[0];
  const code = ['read', 'lives', 'reads'].map(part).join('\n') + main.match(/function tells\(\).*}/)[0];
  return { ticks, reports, ...Function(...Object.keys(env), 'let reading; ' + code + '\nreturn { read, reads, tells };')(...Object.values(env)) };
}

test('with no floor beside the seat he hangs his plate behind him and the story waits, even while the world goes on', async () => {
  const s = stage(1280, 720, LAP), plate = new THREE.Mesh(new THREE.BoxGeometry(.4, .32, .05));
  plate.geometry.translate(0, .16, 0); s.bird.carry(plate, { arms: true });
  s.m.doing = { name: 'seat', part: 1, pose: 0 }; s.world.floor = -100;
  const r = reading(s, { reads: () => true }), film = r.read({ pages: () => LAP, show() {} });
  assert.ok(film.sits); r.reads(.35); r.tells();
  assert.deepEqual(r.reports, [['seat', { free: false, still: false, reads: true }]]);
  const centre = new THREE.Box3().setFromObject(plate).getCenter(new THREE.Vector3());
  assert.ok(s.rig.root.worldToLocal(centre).z < -.55, 'behind his back');
  for (let i = 0; i < 40; i++) r.reads(.25);
  assert.ok(r.ticks.every(t => t <= .1)); near([r.ticks.reduce((x, y) => x + y)], [10.35], .1, 'alive');
  assert.equal(plate.visible, false);
  const home = film.up();
  for (let i = 0; i < 86; i++) r.reads(.04);
  assert.ok(s.lap.on && s.bird.carrying === plate && plate.visible, 'back in his wings during the return');
  while (s.lap.on) r.reads(.04); await home;
  assert.equal(s.bird.carrying, plate); assert.ok(plate.visible); near(plate.scale.toArray(), [1, 1, 1], 1e-6, 'same size on his return');
  for (const trip of [{}, { reads: () => false }]) {
    const ride = reading(s, trip);
    assert.equal(ride.read({}).sits, false);
    for (let i = 0; i < 8; i++) assert.equal(ride.reads(.25), false);
    assert.equal(ride.ticks.length, 0);
  }
});

test('two on the bench choose the nearest free places and the offer disappears when the last one goes', async () => {
  const { orchard, BENCH } = await import('../src/courses/k25/wheel/people.js');
  const { free: nearest } = await import('../src/online/seats.js'), occupied = [], online = { free: (places, me) => nearest(places, me, new Map(occupied.map((p, i) => [i, { s: { ...p, doing: 'seat' } }]))) };
  const hero = { ...BENCH, z: BENCH.z + .8, act() {}, freeze() {} };
  const method = read('src/main.js').match(/    free\(places\) \{.*?}/)[0];
  const free = Function('hero', 'online', 'return ({' + method + '}).free')(hero, online);
  const game = { hero, free, frame() {}, board(way) { assert.ok(way.reads); occupied.push(way.tick()); } };
  const spot = orchard(game, {}).find(s => s.id === 'bench');
  for (const by of [1, 0, -1]) { assert.ok(spot.when()); spot.do(); assert.equal(occupied.at(-1).z, BENCH.z + by); }
  assert.ok(!spot.when()); spot.do(); assert.equal(occupied.length, 3, 'taken between seeing the offer and pressing the key');
});

test('the plate leans across the end of the bench, outside his legs', () => {
  const s = stage(1280, 720, LAP), plate = new THREE.Mesh(new THREE.BoxGeometry(.8, .46, .05));
  plate.geometry.translate(0, .23, 0); s.bird.carry(plate, { arms: true });
  s.m.doing = { name: 'seat', part: 1, pose: 0 };
  /* The middle place on the long bench in the square, looking at him from the path. */
  s.rig.root.rotation.y = s.m.yaw = 0;
  Object.assign(s.eye, { x: 0, y: 2, z: 5, yaw: Math.PI, pitch: .25 });
  const r = reading(s, { reads: true, bench: { x: -1.13, y: -.47, z: -.2, length: 4.6, yaw: 0 } });
  assert.ok(r.read({ pages: () => LAP, show() {} }).sits);
  r.reads(.35);
  const bounds = new THREE.Box3().setFromObject(plate);
  assert.ok(bounds.min.x > 1.16 && bounds.min.x < 1.23 && bounds.min.z < -.5 && bounds.max.z > .1);
  for (let i = 0; i < 17; i++) {
    r.reads(.1); s.camera.updateMatrixWorld(true);
    for (const z of [bounds.min.z, bounds.max.z]) {
      const p = new THREE.Vector3(bounds.max.x, bounds.min.y, z).project(s.camera);
      assert.ok(Math.abs(p.x) < 1 && p.y > -.85, 'the bottom corners clear the skip button ' + [i, p.x, p.y]);
    }
  }
});

test('27/12/2026. A board can lean on a narrow ledge where there is no room to lie flat', async () => {
  const { cast } = await import('../src/engine/physics.js'), { footing, free } = await import('../src/people/steer.js');
  const m = motor(0, 0, 0), code = read('src/main.js').match(/  function atHisSide\([^]*?\n  }/)[0];
  const put = Function('m', 'cast', 'footing', 'vacant', code + '\nreturn atHisSide')(m, cast, footing, free);
  const ledge = { floor: -10, solids: [box(-.48, .48, -.35, 1.15, -5, 0), box(-1, 1, 1.15, 1.3, 0, 1)] };
  assert.ok(put(ledge)?.lean);
  const at = put({ floor: 0, solids: [] });
  assert.ok(Math.hypot(at.x, at.z) >= 1 && !at.lean);
  assert.equal(put({ floor: -10, solids: [] }), null);
});

test('grandma approaches a spare seat from the front and stands up off the wood', async () => {
  const { overlap } = await import('../src/engine/physics.js'), { footing, free } = await import('../src/people/steer.js');
  const chair = { x: 3.1, y: .47, ground: 0, z: .2, yaw: 0 };
  const plank = box(-1, 4, -.35, .35, 0, .47, { bench: true });
  const a = {
    x: 0, y: 0, z: 2, tall: 1.5, r: .28, look() {}, pose() {}, seat() {},
    async walk(x, z, how) { assert.ok(!how.through && !overlap(plank, x, z, this.r)); this.walked = true; return true; },
    aboard(p) { this.sat = p; },
    place(x, z) { assert.ok(!overlap(plank, x, z, this.r)); this.left = true; }
  };
  const probe = { granny: a, post: 'along' }, here = { place: { probe, world: { solids: [plank], floor: 0 }, spots: [{ places: [chair] }] } };
  const code = read('src/main.js').match(/  function companyAside\([^]*?\n  }/)[0];
  const aside = Function('here', 'who', 'game', 'trip', 'lap', 'overlap', 'footing', 'vacant', code + '\nreturn companyAside')(here, { ...chair, x: 0 }, { free: ps => ps[0] }, { bench: { y: 0 } }, {}, overlap, footing, free);
  const leave = aside(0); await Promise.resolve();
  assert.ok(a.walked && a.sat.x === chair.x && a.sat.z === chair.z);
  leave(); assert.ok(a.left);
});
