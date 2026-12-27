/* He takes the book out, sits down and reads, and gets up again (src/book/lap.js). It is the film that the user approved (26/12/2026), so its own numbers stand here: THERE and BACK were
   taken from the scene of Codex, frame by frame, up to 66. After that the new view over the book (27/12/2026). Then what only the game needs: that the paper lies on the pages to the pixel, on a computer and on a phone, that it can be cut short, that it
   waits for the pages, and that afterwards everything is as it was. How it looks beside the film is seen in a browser: tools/play/book.mjs. */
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
const { createLap, level, roomToSit, TIMES, towards, readingPitch, readingPace, path } = await import('../src/book/lap.js'), { avatar } = await import('../src/player/avatar.js'), { motor } = await import('../src/player/motor.js'), { box } = await import('../src/engine/physics.js');

/* [frame (a twenty-fourth of a second of the film), the lens, which way it looks, how wide (degrees), the book: where, how it is turned, how large, how far each half is turned in, then of the
   pigeon: how high his hips are, and how his left wing, his right knee and his neck are turned]. Lengths in his own measure, he looks along +Z. */
const THERE = [[40, [4.3616, 2.1837, 4.2071], [-.7138, -.1692, -.6796], 29, [.6394, 1.5866, .1105], [.1262, -.5267, .0346, .8399], 1, 1.47, 1.0226, [-.0203, -.1608, .6434, .7482], [.4296, 0, 0, .903], [-.0042, .1175, .0183, .9929]],
  [46, [4.3616, 2.1837, 4.2071], [-.7138, -.1692, -.6796], 29, [.0465, 1.5338, .7035], [.1466, -.5211, -.0038, .8408], 1, 1.47, 1.037, [-.6861, -.0341, .1363, .7138], [.3972, 0, 0, .9177], [-.0276, .0061, .0008, .9996]],
  [52, [4.3616, 2.1837, 4.2071], [-.7138, -.1692, -.6796], 29, [-.1297, 1.513, .8829], [.151, -.3712, .0613, .9142], 1, 1.1019, 1.043, [-.7275, .002, -.0081, .686], [.3828, 0, 0, .9238], [.0103, 0, 0, 1.0]],
  [60, [4.3616, 2.1837, 4.2071], [-.7138, -.1692, -.6796], 29, [-.0048, 1.5256, .7646], [.2487, -.014, .0036, .9685], 1, .3396, 1.0556, [-.6244, -.0241, .0965, .7747], [.3498, 0, 0, .9368], [.0952, 0, 0, .9955]],
  [66, [4.4983, 2.1801, 4.0348], [-.7382, -.1692, -.6531], 29, [0, 1.442, .76], [.2547, 0, 0, .967], 1, .31, .972, [-.6606, -.0266, .1063, .7427], [.5246, 0, 0, .8514], [.0457, 0, 0, .999]],
  [68, [4.6107, 2.1694, 3.8539], [-.7605, -.1702, -.6266], 29, [0, 1.4683, .76], [.2543, 0, 0, .9671], 1, .31, .9983, [-.6454, -.026, .104, .7563], [.4782, 0, 0, .8782], [.0492, 0, 0, .9988]],
  [74, [5.0017, 2.2204, 2.9441], [-.8485, -.1998, -.4901], 29.0002, [0, 1.2534, .5997], [.2496, 0, 0, .9683], 1, .31, .7134, [-.6174, -.0224, .0896, .7812], [.5995, 0, 0, .8004], [.0328, 0, 0, .9995]],
  [80, [4.9997, 2.2997, 1.5897], [-.9263, -.2603, -.2723], 30.0583, [0, .6593, .54], [.2776, 0, 0, .9607], 1, .31, .2792, [-.522, -.0184, .0735, .8496], [.2712, 0, 0, .9625], [.1887, .0017, -.0088, .982]],
  [90, [3.5464, 2.1471, -.3401], [-.9096, -.3668, .1953], 35.293, [0, .6622, .5454], [.2482, 0, 0, .9687], 1, .2692, .2303, [-.532, -.0188, .0751, .8432], [.2765, 0, 0, .961], [.2314, -.0384, -.0091, .9721]],
  [100, [1.6316, 1.6842, -.8321], [-.6818, -.3717, .63], 42.601, [0, .8556, .568], [.2064, 0, 0, .9785], 1, .1791, .2471, [-.5903, -.0203, .081, .8029], [.2721, 0, 0, .9623], [.3379, .0434, .0156, .94]],
  [110, [.3879, 1.3089, -.5092], [-.337, -.258, .9055], 49.5549, [0, 1.0453, .5969], [.127, 0, 0, .9919], 1, .0796, .2497, [-.6524, -.018, .0719, .7542], [.2713, 0, 0, .9625], [.3271, .1063, .0371, .9383]],
  [126, [-.1169, 1.2979, -.1951], [0, -.124, .9923], 55, [0, 1.2, .62], [.0621, 0, 0, .9981], 1, 0, .228, [-.7135, -.0185, .0742, .6965], [.277, 0, 0, .9609], [.2904, 0, 0, .9569]]];
const BACK = [[1, [-.1126, 1.2968, -.1952], [-.0042, -.1249, .9922], 54.9345, [0, 1.1993, .6199], [.0624, 0, 0, .9981], 1, .0003, .2281, [-.7132, -.0185, .0742, .6968], [.277, 0, 0, .9609], [.2312, .0594, .0141, .971]],
  [10, [.3879, 1.2985, -.5108], [-.337, -.258, .9055], 49.5549, [0, 1.0319, .5953], [.1299, 0, 0, .9915], 1, .0852, .24, [-.6525, -.0178, .0714, .7542], [.2741, 0, 0, .9617], [.2499, .0591, .0153, .9663]],
  [20, [2.7467, 1.9852, -.7017], [-.8399, -.3858, .3817], 38.111, [0, .7166, .5486], [.2616, 0, 0, .9652], 1, .2459, .252, [-.5419, -.0203, .0811, .8363], [.2706, 0, 0, .9627], [.2688, .0588, .0164, .9613]],
  [30, [5.084, 2.0547, 2.0691], [-.9049, -.2378, -.353], 29.4904, [-.0619, .6078, .5939], [.2331, -.1779, .0434, .955], 1, .6882, .24, [-.5926, -.0099, .0396, .8045], [.2741, 0, 0, .9617], [.1698, .0286, .0049, .985]],
  [38, [4.4605, 1.7524, 4.0891], [-.731, -.1692, -.6611], 29, [-.1899, .6525, .8172], [.1036, -.5312, .0656, .8384], 1, 1.4695, .2163, [-.7333, .0133, -.0534, .6777], [.823, 0, 0, .5681], [.0106, 0, 0, .9999]],
  [46, [4.3616, 1.8675, 4.2071], [-.7138, -.1692, -.6796], 29, [-.19, .8435, 1.0304], [.1058, -.5312, .0671, .8379], 1, 1.47, .347, [-.8365, .0186, -.0745, .5425], [.9792, 0, 0, .2031], [-.0536, 0, 0, .9986]],
  [54, [4.3616, 2.1135, 4.2071], [-.7138, -.1692, -.6796], 29, [-.19, 1.4449, .966], [.1132, -.5306, .0717, .837], 1, 1.47, .9709, [-.739, .012, -.0482, .6718], [.5264, 0, 0, .8502], [-.0087, 0, 0, 1.0]],
  [62, [4.3616, 2.1837, 4.2071], [-.7138, -.1692, -.6796], 29, [-.1182, 1.5383, .8681], [.129, -.5273, .0517, .8383], 1, 1.47, 1.0601, [-.7316, .0036, -.0144, .6816], [.3373, 0, 0, .9414], [.0122, .1062, .004, .9943]],
  [70, [4.3616, 2.1837, 4.2071], [-.7138, -.1692, -.6796], 29, [.6412, 1.5773, .1088], [.1332, -.5254, .0317, .8397], 1, 1.47, 1.013, [-.074, -.1659, .6637, .7256], [.4495, 0, 0, .8933], [.0358, .3205, .0412, .9457]]];

const LAP = { left: 41, top: 68, width: 494, height: 577, span: 1, side: 0, lay: 'one' };
const PC = { left: 134, top: 70, width: 1012, height: 572, span: 2 };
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
const same = (s, [frame, ...his]) => s.now().forEach((v, i) => { const want = [his[i]].flat(); near(v.length === 4 ? turned(v, want) : v, want, .0006, `${NAMES[i]}, frame ${frame}`); });

test('the approved film and its view over one page, number for number, there and back', () => {
  const s = stage(1280, 720, LAP); s.begin();
  let i = 0;
  for (const row of THERE) { while (i < row[0]) { s.lap.step(1 / 30); i++; } if (row[0] < 126) same(s, row); }
  s.lap.step(1 / 30); assert.equal(s.shown, 1); same(s, THERE.at(-1));
  s.lap.up(); i = 0;
  for (const row of BACK) { while (i < row[0]) { s.lap.step(1 / 30); i++; } same(s, row); }
});

test('it takes as long as the film, and then it stands still; any time later the same; a key ends it at once, there and back; and whoever wants less motion sees nothing move', async () => {
  const s = stage(1280, 720, PC), secs = TIMES.top / TIMES.pace, home = TIMES.home / TIMES.pace; assert.ok(Math.abs(secs - 4.2) < 1e-9 && home < 3.7);
  assert.equal(s.begin(), true); assert.equal(s.lap.going, true); const first = s.until(); assert.ok(Math.abs(first - secs) < .04, `there: ${first}`); assert.equal(s.lap.going, false);
  /* the pages come over it, then the book itself is taken away behind them, and after that nothing is drawn */
  assert.equal(s.lap.step(1 / 60), false); assert.equal(s.book().visible, true); let n = 0; for (let i = 0; i < 60; i++) n += s.lap.step(1 / 60); assert.equal(n, 1); assert.equal(s.book().visible, false);
  let up = false; const kept = s.lap.up().then(() => { up = true; }); assert.equal(s.lap.going, true); s.lap.step(1 / 60); assert.equal(s.book().visible, true); let t = 0; while (s.lap.on) { s.lap.step(1 / 60); t += 1 / 60; } assert.ok(Math.abs(t - home) < .04, `back: ${t}`); await kept; assert.ok(up, 'whoever waits for him is told');
  s.begin(); assert.ok(Math.abs(s.until() - first) < .02, 'the second time'); s.lap.up(); s.lap.step(1 / 60); s.lap.skip(); s.lap.step(1 / 60); assert.equal(s.lap.on, false, 'a key on the way back');
  s.begin(); for (let i = 0; i < 6; i++) s.lap.step(1 / 60); s.lap.skip(); assert.ok(s.until() <= 1 / 60 + 1e-9, 'a key on the way there'); s.back();
  assert.equal(s.begin({ cut: true }), true); const pictures = s.drawn.length; assert.ok(s.until() <= 1 / 60 + 1e-9); assert.equal(s.drawn.length, pictures + 1); s.lap.up(); s.lap.step(1 / 60); assert.equal(s.lap.on, false);
});

test('the lens, horizon and corners of every layout, including both sides of a single page', () => {
  for (const [w, h, lay, left, top, width, height, pitch, horizon] of [
    [1280,720,'one',41,68,494,577,7.1,274], [1366,650,'one',41,68,494,507,7.1,247],
    [1920,1080,'two',454,392,1012,610,16,243], [1920,900,'two-left',105,141,1012,610,7.1,342],
    [844,390,'low',105,50,463.5,312,1.2,187], [390,844,'band',24.7,287.44,340.6,481.56,22,178],
    [2560,1080,'two',774,392,1012,610,16,243], [2560,1440,'two',774,752,1012,610,10.4,466]
  ]) for (const side of lay.startsWith('two') ? [0] : [0, 1]) {
    const span = lay.startsWith('two') ? 2 : 1, s = stage(w, h, { left, top, width, height, span, side, lay }), sides = span === 1 ? [1 - side] : [0, 1];
    const c = s.camera, name = w + ' × ' + h + ' side ' + side;
    s.begin();
    let seen;
    const frame = () => {
      s.lap.step(1 / 60); if (!s.book()?.visible) return;
      c.updateMatrixWorld(true);
      for (const i of sides) {
        const f = s.book().children[i].children[1];
        for (const x of [-.275, .275]) for (const y of [-.352, .352]) {
          const corner = f.localToWorld(new THREE.Vector3(x, y, 0)).applyMatrix4(c.matrixWorldInverse);
          assert.ok(-corner.z > c.near, name + ' cut the paper');
        }
      }
    };
    for (let i = 1; i <= 254 && !s.shown; i++) {
      frame();
      if (i >= 192) { const now = s.book().children.map(o => o.visible); seen ??= now; assert.deepEqual(now, seen); }
    }
    near(s.paper(...sides), [left, top, left + width, top + height], .05, name);
    near([c.fov, -c.rotation.x * 180 / Math.PI], [w < h ? 70 : 55, pitch], .2, name);
    near([h * (1 + Math.tan(c.rotation.x) / Math.tan(c.fov * Math.PI / 360)) / 2], [horizon], 3, name);
    if (span === 1) {
      const face = i => s.book().children[i].children[1], local = (i, x) => s.book().worldToLocal(face(i).localToWorld(new THREE.Vector3(x, .352, 0)));
      for (const x of [-.275, .275]) {
        const folded = local(side, -x), paper = local(1 - side, x);
        near([folded.x, folded.y], [paper.x, paper.y], .01, name + ' folded half'); assert.ok(folded.z > paper.z);
      }
      if (w === 1280) {
        const xs = [];
        s.book().traverseVisible(o => {
          const a = o.geometry?.attributes.position;
          for (let i = 0; i < a?.count; i++) xs.push((o.localToWorld(new THREE.Vector3().fromBufferAttribute(a, i)).project(c).x + 1) * w / 2);
        });
        const over = side ? left - Math.min(...xs) : Math.max(...xs) - left - width;
        assert.ok(over <= 17, name + ' binding ' + over);
      }
    }
    s.lap.up(); while (s.lap.on) frame();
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

test('only his wings remain in the close-up and the world is drawn once', () => {
  const s = stage(1280, 720, PC), layer = () => s.rig.body.layers.mask + s.rig.line.layers.mask; let mixed = 0, close = 0; s.begin();
  s.view.draw = () => {
    if (layer()) return;
    const hands = s.rig.root.children.filter(o => o.isSkinnedMesh && o.layers.mask);
    assert.equal(hands.length, 2);
    for (const hand of hands) {
      const { index, attributes } = hand.geometry;
      assert.ok(index.count > 30 && index.count < s.rig.body.geometry.index.count);
      const bones = new Set(Array.from(index.array, i => hand.skeleton.bones[attributes.skinIndex.getX(i)]));
      assert.deepEqual([...bones].sort((a, b) => a.id - b.id), [s.rig.joints.wingL, s.rig.joints.wingR]);
    }
    close++;
  };
  while (!s.shown) { s.lap.step(1 / 30); s.lap.draw({}); mixed = s.cleared.length; } assert.equal(layer(), 0); assert.equal(mixed, 0); assert.ok(close > 20);
  s.lap.up(); for (let i = 0; i < 30; i++) { s.lap.step(1 / 30); s.lap.draw({}); } assert.equal(layer(), 2);
  /* By his layer: before each picture the coast says of everybody whether he is near enough to be seen, and used to bring him back. */
  assert.match(read('src/courses/k25/coast/index.js'), /b\.visible = d < 76 \* z/); assert.doesNotMatch(read('src/book/lap.js'), /(body|line)\.visible/);
});

test('until the pages say where they are he sits and goes on reading, and when the window changes the lens follows them', () => {
  let r = null, shown = 0; const s = stage(1280, 720, null);
  assert.equal(s.lap.begin({ world: s.world, m: s.m, eye: s.eye, pages: () => r, show() { shown++; } }), true);
  for (let i = 0; i < 360; i++) s.lap.step(1 / 60); assert.ok(s.rig.joints.hips.position.y < .3 && s.rig.body.layers.mask === 1 && !shown, 'he sits, seen from outside');
  r = PC; for (let i = 0; i < 180 && !shown; i++) s.lap.step(1 / 60); assert.equal(shown, 1); near(s.paper(0, 1), [134, 70, 1146, 642], .05, 'when they came');
  for (let i = 0; i < 60; i++) s.lap.step(1 / 60); r = { left: 300, top: 80, width: 700, height: 500, span: 2 }; assert.equal(s.lap.step(1 / 60), false); dispatch('resize'); assert.equal(s.lap.step(1 / 60), true);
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
  const s = stage(1280, 720, PC); s.begin(); for (let i = 0; i < 80; i++) s.lap.step(1 / 60); const free = tall(s, 720), side = Math.sign(s.now()[0][0]); assert.equal(side, 1); assert.equal(s.lap.side, side); s.back();
  const at = (a, d) => { const x = Math.sin(.6 + a) * d, z = Math.cos(.6 + a) * d; return box(x - .3, x + .3, z - .3, z + .3, 0, 4); };
  /* a tree: the camera of the game goes through it, and still it would stand before him */
  s.begin({ world: { solids: [{ ...at(.81, 2), cam: false }], floor: 0 } }); for (let i = 0; i < 80; i++) s.lap.step(1 / 60); assert.equal(Math.sign(s.now()[0][0]), -1); assert.equal(s.lap.side, -1); s.back();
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

test('he turns in .28 s, stays whole while sitting and changes to his own view before the lens reaches his neck', () => {
  const s = stage(1280, 720, LAP);
  s.m.yaw += 2.3; s.begin(); s.lap.step(.28);
  near([s.rig.root.rotation.y], [s.m.yaw], 1e-8, 'body');
  s.until();
  near([s.camera.rotation.y - Math.PI], [s.m.yaw], 1e-8, 'lens');
  for (const [t, own] of [[2.7, false], [3.3, true]]) assert.equal(path(t * TIMES.pace, 0, 0, { tilt: .2 }).firstPerson, own);
  s.back();
});

test('he stays on the seat, looks round from there and gives the game its lens back', async () => {
  for (const name of ['seat', 'sat']) {
    const s = stage(1280, 720, LAP), { rig, bird, m, lap, camera } = s;
    const doing = m.doing = { name, part: name === 'seat' ? 1 : 0, pose: 0 };
    for (let i = 0; i < 2; i++) { m.fresh = true; bird.show(m, .1); }   /* past the half pose between acts */
    const kids = rig.root.children.length;
    assert.ok(s.begin({ seated: true, aside: 1.6 }));
    const frame = () => {
      lap.step(1 / 60);
      near([rig.joints.hips.position.y], [.24], .08, 'hips');
      assert.ok(rig.root.children.slice(kids + 1).every(o => !o.visible), 'no dust, no dark');
    };
    for (let i = 0; i < 260 && !lap.shown; i++) frame();
    near([camera.rotation.y - Math.PI], [m.yaw + 1.6], 1e-8, 'towards the view');
    near(s.paper(1), [41, 68, 535, 645], .05, 'held aside');
    lap.step(.41); assert.equal(camera.near, .1); assert.ok(!bird.shadow.visible);
    lap.raise(true); lap.step(.22);
    near([(1 + Math.tan(camera.rotation.x) / Math.tan(camera.fov * Math.PI / 360)) / 2], [.45], 1e-6, 'raised');
    lap.look(9, -9); near([lap.turn.yaw, lap.turn.pitch], [.15, -.5], 1e-8, 'left');
    lap.look(-9, 9); near([lap.turn.yaw, lap.turn.pitch], [-3.35, .35], 1e-8, 'right');
    lap.raise(false); const centred = lap.centre(); lap.step(.25); await centred;
    near(s.paper(1), [41, 68, 535, 645], .05, 'back');
    lap.up(); while (lap.on) frame();
    assert.equal(m.doing, doing); assert.ok(bird.shadow.visible);
    near(camera.position.toArray(), [s.eye.x, s.eye.y, s.eye.z], 1e-9, 'the game');
  }
});

test('looking aside fits the next seated reader, including his feet, on a desktop and a phone', () => {
  for (const [w, h, page] of [[1280, 720, LAP], [390, 844, { left: 25, top: 287, width: 341, height: 482, span: 1, lay: 'band' }]]) {
    const s = stage(w, h, page), { m, camera, lap } = s;
    m.doing = { name: 'seat', part: 1, pose: 0 };
    const x = Math.cos(m.yaw), z = -Math.sin(m.yaw), other = { x, y: 0, z, doing: 'seat' };
    s.begin({ seated: true, neighbours: new Map([[1, { s: other }]]) }); s.until(); lap.step(.5);
    lap.raise(true); lap.look(Math.PI / 2, 0); lap.step(.25); camera.updateMatrixWorld(true);
    for (const [y, d] of [[1.28, 0], [-.36, .35], [.44, .75], [.52, -.24]]) {
      const p = new THREE.Vector3(x - z * d, y, z + x * d).project(camera);
      assert.ok(Math.max(Math.abs(p.x), Math.abs(p.y)) < 1, [w, y, d, p.x, p.y].join(' '));
    }
    s.back();
  }
});

test('at the leaning board his feet fit first, his bag and wings a step further on', () => {
  const m = motor(0, 0, 0), world = { solids: [box(-1, 1, -.8, -.4, 0, 2, { cam: false, tag: 'post' })], floor: 0 };
  m.body.grounded = true;
  assert.ok(!roomToSit(world, m));
  m.body.z += .9; assert.ok(roomToSit(world, m));
});

test('the seated orbit clears the coach rail without jumping to his lap when his hands drop', () => {
  const s = stage(1280, 720, LAP), p = s.camera.position;
  s.m.doing = { name: 'seat', part: 1, pose: 0 }; s.m.yaw = s.rig.root.rotation.y = 0;
  s.world.solids.push(box(.64, .79, -4, 4, -.48, .66));
  const eye = { ...s.eye, x: 0, z: -3, yaw: 0 };
  assert.ok(s.begin({ seated: true, eye }));
  const step = () => {
    const before = p.clone(); s.lap.step(1 / 60);
    assert.ok(p.distanceTo(before) < .5);
    assert.ok(p.x < .64 || p.x > .79 || p.y > .66);
  };
  s.lap.step(0);
  for (let i = 0; i < 260; i++) step();
  s.lap.up();
  for (let i = 0; i < 220; i++) step();
});

test('the shift for a right page clears the station wall on the way in and out', () => {
  const s = stage(1280, 720, { ...LAP, side: 1 });
  s.m.doing = { name: 'seat', part: 1, pose: 0 }; s.m.yaw = s.rig.root.rotation.y = 0;
  s.world.solids.push(box(-1, -.35, -6, 6, -1, 4));
  const eye = { ...s.eye, x: 0, z: -3, yaw: 0 };
  assert.ok(s.begin({ seated: true, eye }));
  const step = () => { s.lap.step(1 / 60); assert.ok(s.camera.position.x > -.35); };
  for (let i = 0; i < 260; i++) step();
  near(s.paper(0), [41, 68, 535, 645], .05, 'right page at the wall');
  s.lap.up();
  for (let i = 0; i < 220; i++) step();
  assert.ok(!s.lap.on);
});

test('he keeps an open view over a low backrest and turns away from walls', () => {
  const m = motor(0, 0, 0), wall = (z, x = -50) => box(x, 50, z, z + .2, 0, 3);
  const by = (...solids) => towards({ solids, floor: 0 }, m, false);
  assert.equal(by(wall(25.1)), 0);
  assert.equal(by(wall(12.1)), -1.6);
  assert.equal(by(wall(5)), -1.6);
  assert.equal(by(box(-50, 50, 1, 1.15, 0, .66)), 0, 'he sees the valley over the parapet');
  assert.notEqual(by({ ...wall(1), cam: false }), 0, 'a solid ignored by the walking lens still blocks the page');
  assert.equal(by({ ...wall(1), cam: false, barrier: 'ditch' }), 0);
  assert.ok(towards({ solids: [box(-5, -.8, 3, 3.1, .47, 1, { cam: false, bench: true })], floor: 0 }, m, false) > 0, 'a bench only in the free strip counts too');
  /* 27/12/2026. On the square he sat down right behind a bench, and its back filled his window. Now he looks past its near end; and farther off it is part of the view. */
  const back = z => box(-3.9, .7, z, z + .06, 0, 1, { cam: false, bench: true });
  assert.ok(by(back(1.8)) > 0, 'he looks past the near end of the bench');
  assert.equal(by(back(6)), 0);
  for (const tag of ['actor', 'post', 'tree', 'crate']) {
    assert.notEqual(by(box(-2.2, -.8, 2, 2.4, 0, 2.1, { tag, cam: false })), 0, tag);
  }
  /* A seat facing a long wall, a house to his left, open for 26 m on his right. */
  assert.equal(towards({ solids: [wall(1), box(.8, 4, -10, 4, 0, 5), box(-27, -26, -50, 50, 0, 5)] }, m, true), -1.6);
});

test('the world leaves slow pictures out during a turn and uses the best of three pixel readings', () => {
  for (const [soft, ms, hz] of [[false, 5, Infinity], [false, 12, 30], [false, 20, 8], [true, 40, 8], [true, 70, 4]]) {
    const p = readingPace(soft);
    assert.ok(!p.probe(1499)); assert.equal(p.probe(1500), soft);
    p.sample(1500, ms); assert.equal(p.rate(true), hz); assert.equal(p.rate(false), 4);
    p.rest(1600, 400); p.rest(1700, 150);
    assert.equal(p.due(1999, .4, true), hz === Infinity); assert.ok(p.due(2000, .4, true));
    assert.equal(p.due(2100, .01, true), hz === Infinity);
    if (!soft) continue;
    p.sample(3000, 274); p.sample(4500, 100); assert.equal(p.rate(true), hz);
    assert.ok(!p.probe(34499) && p.probe(34500)); p.sample(34500, 70); assert.equal(p.rate(true), 4);
  }
});

test('the book, the style sheet and the player agree on one page or two, and a leaf that fits stays without a bar', () => {
  const held = read('src/book/held.js'), rule = '(max-width: 1749px), (max-height: 549px)';
  for (const s of [held, read('src/book/held.css'), read('tools/play/book.mjs')]) assert.ok(s.includes(rule));
  const lay = Function('return ' + held.match(/const lay = (.*);/)[1])();
  for (const [w, h, how] of [[1280,720,'one'], [1366,650,'one'], [1536,740,'one'], [1749,1000,'one'], [1920,1080,'two'], [1920,900,'two-left'], [844,390,'low'], [390,844,'band'], [1750,550,'two-left'], [1750,920,'two']]) assert.equal(lay(w, h), how);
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

test('only the processor skips the picture under the paper, and only while it stays there', async () => {
  const { soft } = await import('../src/engine/samples.js'), was = soft.on;
  const s = stage(1280, 720, LAP), scene = new THREE.Scene();
  let cover;
  s.view.draw = () => { cover = scene.children[0]; };
  try {
    soft.on = true; s.begin(); s.until(); s.lap.draw(scene); assert.ok(!cover);
    s.lap.step(.41); s.lap.draw(scene);
    assert.ok(cover.material.depthWrite && !cover.material.colorWrite);
    assert.equal(scene.children.length, 0);
    near([(1 + cover.position.x - cover.scale.x) * 640, (1 - cover.position.y - cover.scale.y) * 360], [LAP.left + 8, LAP.top + 8], .01, 'inside the page');
    soft.on = false; s.lap.draw(scene); assert.ok(!cover);
    soft.on = true; s.lap.raise(true); s.lap.step(.22); s.lap.draw(scene); assert.ok(!cover);
    s.lap.raise(false); s.lap.step(.05); s.lap.draw(scene); assert.ok(!cover);
    s.back();
  } finally { soft.on = was; }
});

/* Only the part of main that holds the film. Nothing here needs a WebGL renderer, the keyboard, the story or the network. */
function reading(s, trip) {
  const ticks = [], reports = [], noop = () => {}, fail = () => assert.fail('the story ran');
  const here = { place: { world: s.world, update: fail, alive: dt => ticks.push(dt) }, actors: [] };
  const env = {
    here, trip, state: 'play', hero: { doing: 'seat' }, m: s.m, pigeon: s.bird, lap: s.lap, who: {}, lens: { eye: s.eye },
    progress: { kept: noop }, input: { clear: noop, unlock: noop }, audio: { reads: noop, listen: noop },
    stage: {}, soft: { on: true }, calm: {}, val: v => typeof v === 'function' ? v() : v, PIGEON_SCALE: .72,
    feel: noop, companyAside: noop, level, towards, readingPitch, readingPace, document: { hasFocus: () => true },
    picture: { style: {} }, game: { time: 0 }, view: s.view, dirty: false, ui: { place: noop }, beside: { step: noop },
    online: { tell: (m, data) => reports.push([m.doing.name, data]) }, others: noop, fault: fail, free: true
  };
  const main = read('src/main.js'), part = name => main.match(new RegExp('  function ' + name + '\\([^]*?\\n  }'))[0];
  const code = ['read', 'lives', 'reads'].map(part).join('\n') + main.match(/function tells\(\).*}/)[0];
  return { ticks, reports, ...Function(...Object.keys(env), 'let reading, hand; ' + code + '\nreturn { read, reads, tells };')(...Object.values(env)) };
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

test('27/12/2026. A pillar above the walking lens cannot give a shot through his crown', () => {
  const s = stage(1920, 1080, PC), c = s.camera;
  s.begin({ eye: { x: 0, z: -.1, y: 2.8, yaw: .6, pitch: 1.49 } });
  for (let i = 0; i < 60; i++) {
    s.lap.step(1 / 30);
    assert.ok(Math.hypot(c.position.x, c.position.z) > 1.5 && Math.abs(c.rotation.x) < .65);
  }
  s.back();
});

test('the horizon leaves land above or beside the page even without a film', () => {
  for (const [w, h] of [[1280, 720], [1920, 1080], [390, 844], [844, 390]]) {
    globalThis.innerWidth = w; globalThis.innerHeight = h;
    const c = { aspect: w / h, fov: w < h ? 90 : 55 };
    const f = (1 - Math.tan(readingPitch(c)) / Math.tan(c.fov * Math.PI / 360)) / 2;
    assert.ok(f > .06 && f < (w === 390 ? .24 : w === 1920 ? .31 : .5), [w, f]);
  }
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
