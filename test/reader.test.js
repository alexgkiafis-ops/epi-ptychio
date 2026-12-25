/* Grandma's manuals (src/ui/reader.js): what every one of them has to be so that it can lie in there. Whether what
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
