/* Grandma's manuals in the open book that the pigeon holds (src/ui/reader.js, src/ui/folio.js): what every one of them has to be so that it can lie in there. Whether what
   they say is true is worked out in test/books-1 to 3 and test/paper.test.js, and how they look and turn is played in a browser: tools/play/book.mjs. */
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';
import { BOOKS } from '../src/courses/k25/books/list.js';

const read = file => readFileSync(new URL(`../${file}`, import.meta.url), 'utf8');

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

test('there is one open book: the manuals lie in the one that the book of the course lies in', () => {
  const reader = read('src/ui/reader.js'), css = read('src/ui/reader.css'), held = read('src/book/held.js');
  for (const text of [reader, held]) assert.match(text, /import \{ openFolio \} from '(\.\.\/ui|\.)\/folio\.js';/);
  assert.ok(!/createElement|addEventListener\('keydown'/.test(reader), 'no box and no keys of its own');
  assert.match(reader, /folio\.sees\(l\.el\) && l\.key\(e\.code\)/, 'only what is in sight gets the letters');
  /* It is a page of that book and not a screen, and the game's own «.said» does not reach into it (src/ui/style.css). */
  assert.ok(!/\.reader\{[^}]*(position:absolute|inset:0|z-index)/.test(css)); assert.match(css, /\.reader \.said\{position:static;[^}]*opacity:1/);
  assert.match(read('src/ui/style.css'), /\n\.said\{position:absolute;inset:0;/, 'if this rule goes, the line above may go too');
});
