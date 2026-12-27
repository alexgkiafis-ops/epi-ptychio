/* The reader one sees on a bench (src/online/reader.js), and Grandma's manuals (src/ui/reader.js): what every one of them has to be so that it can lie in there. Whether what
   they say is true is worked out in test/books-1 to 3 and test/paper.test.js. */
import assert from 'node:assert/strict';
import test from 'node:test';
import { BOOKS } from '../src/courses/k25/books/list.js';

test('every manual is pages with a name and a text, and what can be tried has its place in the text', async () => {
  for (const [id, book] of Object.entries(BOOKS)) {
    const { PAGES } = await book.load();
    assert.ok(Array.isArray(PAGES) && PAGES.length >= 3, id); assert.ok(book.title && book.about, id);
    for (const [i, p] of PAGES.entries()) {
      assert.ok(typeof p.title === 'string' && p.title.trim() && typeof p.html === 'string' && p.html.length > 40, `${id}, page ${i + 1}`);
      assert.equal(typeof p.live === 'function', /class="live\b/.test(p.html), `${id}, «${p.title}»: reader.js gives the place with the class live to whatever works`);
      assert.ok(!/<h[12]\b/.test(p.html), `${id}, «${p.title}»: its name is its only heading`);
    }
  }
});

test('another reader stays on his seat for the whole film and keeps it afterwards', async () => {
  await import('./kit/place.js');   /* the canvas for his book */
  const { createReader } = await import('../src/online/reader.js'), { avatar } = await import('../src/player/avatar.js'), { motor } = await import('../src/player/motor.js');
  const { Scene } = await import('three');
  for (const name of ['seat', 'sat']) {
    const m = motor(0, 0, 0), bird = avatar(), reader = createReader(bird);
    m.body.y = 14.47; m.doing = { name, part: name === 'seat' ? 1 : 0, pose: 0 };
    bird.enter(new Scene()); bird.show(m, 0);
    const kids = bird.root.children.length;
    reader.begin();
    for (let i = 0; i < 300; i++) {
      reader.step(1 / 30, i < 175, m);
      assert.ok(Math.abs(bird.model.joints.hips.position.y - .24) <= .08);
      if (i === 120) assert.ok(reader.on && bird.root.children[kids].visible);
    }
    assert.ok(!reader.on); assert.equal(bird.root.position.y, 14.47); assert.equal(bird.root.children.length, kids);
    assert.equal(bird.model.joints.wingL.scale.y, 1);
  }
});

/* The user, 27/12/2026: «does the bird's beak go through the book while he is reading? this is important cause other people can see you studying it shouldnt look bad». On a bench it did, and in every pose the leaf that he turned
   went through it. So every point of his head and beak is held against both halves of the book and against the leaf on its way, for a whole minute, and while he takes it out. */
test('no beak in the book and no leaf through the beak: on the ground, on a seat and on his feet', async () => {
  const { createReader } = await import('../src/online/reader.js'), { avatar } = await import('../src/player/avatar.js'), { motor } = await import('../src/player/motor.js'), { Scene, Vector3 } = await import('three'), v = new Vector3(), w = new Vector3();
  for (const [how, doing, feet] of [['on the ground', null, false], ['on a seat', { name: 'seat', part: 1, pose: 0 }, false], ['on his feet', null, true]]) for (const from of [Infinity, 0]) {
    const m = motor(0, 0, 0), bird = avatar(), reader = createReader(bird), { model } = bird, { body } = model, { skinIndex } = body.geometry.attributes; bird.enter(new Scene()); m.doing = doing; bird.show(m, 1 / 16); reader.begin(from, feet);
    const head = Array.from({ length: skinIndex.count }, (_, i) => i).filter(i => body.skeleton.bones[skinIndex.getX(i)] === model.joints.head); assert.ok(head.length > 40); let was = null, seen = 0, turned = 0;
    for (let f = 0; f < 16 * (from ? 61 : 6); f++) {
      reader.step(1 / 16, true, m); model.root.updateMatrixWorld(true); const book = model.root.children.find(o => o.rotation.order === 'YXZ' && o.children.length > 4); if (!book?.visible) { was = null; continue; } seen++;
      const leaf = book.children[4], now = leaf.visible ? {} : null; turned += +!!now;
      for (const i of head) {
        body.localToWorld(body.getVertexPosition(i, v)); const at = `${how}, ${from ? 'he reads' : 'he takes it out'}, picture ${f}`;
        for (const side of [0, 1]) { book.children[side].worldToLocal(w.copy(v)); const x = side ? w.x : -w.x; assert.ok(x < -.02 || x > .567 || Math.abs(w.y) > .361 || w.z < -.052 || w.z > .108, `his beak is in the book: ${at}`); }
        if (now) { leaf.worldToLocal(w.copy(v)); now[i] = w.z; assert.ok(!(was && Math.sign(was[i]) !== Math.sign(w.z) && w.x > 0 && w.x < .51 && Math.abs(w.y) < .33), `the leaf goes through his beak: ${at}`); }
      }
      was = now;
    }
    assert.ok(seen > 40 && (from ? turned > 60 : true), `${seen} pictures, ${turned} of a leaf`);
  }
});
