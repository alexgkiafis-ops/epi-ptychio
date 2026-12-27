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
