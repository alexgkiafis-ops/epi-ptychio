/* The numbers of the pages (node tools/book.mjs leaves): every chapter is laid once on a sheet of one size, 426 pixels wide, in a real browser, and cut there. What comes out is
   src/courses/k25/book/leaves.json, and the open book of the game puts exactly those blocks on each leaf, on every screen (src/book/leaves.js). The rule is Codex's
   (paginate.cjs of the prototype), number for number. Whoever changes a chapter runs it again: test/book-leaves.test.js says so.
     texts() → [{ id, number, html }]     every chapter as the players get it, and after them the glossary. Only Node
     mark(html) → what a chapter is known by: other text, other mark
     measure(texts) → { id: { mark, cuts, starts, anchors } }     cuts: the block each leaf begins with, and at the end how many blocks there are. starts: { section: its first block }.
                          anchors: { id: the leaf it is on, from 0 }     It opens a browser
     written(layout) → that as the text of the file */
import { createHash } from 'node:crypto';
import { join } from 'node:path';
import { lexicon } from '../../src/book/shell.js';
import { book } from './vite.mjs';
import { HOME } from './files.mjs';

export const FILE = join(HOME, 'leaves.json');
export const mark = html => createHash('sha256').update(html).digest('hex').slice(0, 10);

const data = ({ code }, n = 0) => { const m = [...code.matchAll(/JSON\.parse\(("(?:[^"\\]|\\.)*")\)/g)][n]; return JSON.parse(JSON.parse(m[1])); };
export async function texts() {
  const plugin = book(); plugin.configResolved({ command: 'build', root: HOME, build: { outDir: 'dist' } });
  const chapters = data(await plugin.load('\0virtual:book')), out = [];
  for (const c of chapters) out.push({ id: c.id, number: c.number, html: data(await plugin.load(join(HOME, `${String(c.number).padStart(2, '0')}-${c.id}.md`))).html });
  return [...out, { id: 'lexiko', number: out.length + 1, html: lexicon(data(await plugin.load('\0virtual:book-words')), chapters) }];
}

/** In the page. Everything on it is measured in the same shadow root, with the same three style sheets, as in the open book. */
async function cut(all) {
  const { lift } = await import('/src/book/leaves.js'), sheets = await Promise.all(['book', 'basic', 'held'].map(n => import(`/src/book/${n}.css?inline`)));
  const host = document.createElement('div'); document.body.className = ''; document.body.replaceChildren(host);   /* the class: that page is a sheet of the book itself, and its width would be asked */
  const root = host.attachShadow({ mode: 'open' }); root.innerHTML = `<style>${sheets.map(s => s.default).join('\n')}</style><div class="vivlio text" style="position:absolute;width:426px;top:0;left:0;visibility:hidden"></div>`;
  const desk = root.lastElementChild, out = {};
  for (const { id, html } of all) {
    const { article, blocks } = lift(html), copy = article.cloneNode(true), anchors = {}, cuts = [0], starts = {}; let height = 0;
    desk.replaceChildren(copy); await document.fonts.ready;
    for (const [i, el] of blocks.entries()) {
      const nested = el.parentElement !== article, own = nested ? copy.children[[...article.children].indexOf(el.parentElement)] : copy, e = own.children[[...el.parentElement.children].indexOf(el)];
      const size = e.offsetHeight + 17 + (e.querySelector('[data-live]') || e.hasAttribute('data-live') ? 38 : 0), start = e.matches('h2,.problem,.sections,.head,.lexicon>section'), before = blocks[i - 1];
      if (height && (start || height + size > 458) && !before?.matches('h2,h3') && !before?.textContent.trim().endsWith(':')) { cuts.push(i); height = 0; }
      const leaf = cuts.length - 1;
      if (nested && el === el.parentElement.firstElementChild) { anchors[own.id] = leaf; starts[own.id] = i; }
      if (e.id) anchors[e.id] = leaf;
      for (const node of e.querySelectorAll('[id]')) anchors[node.id] = leaf;
      height += size; if (e.matches('.head,.sections')) height += 500;
    }
    cuts.push(blocks.length); out[id] = { cuts, starts, anchors };
  }
  return out;
}

export async function measure(all) {
  const { launch, serve } = await import('../browser.mjs'), site = await serve(), chrome = await launch({ width: 1280, height: 720 });
  try {
    const page = await chrome.page(`${site.url}vivlio/`), out = {};
    await page.until(`!!document.querySelector('.vivlio') && document.fonts.ready.then(() => true)`);
    /* A few at a time: a page that is given three megabytes at once takes them, but its answer would come all at the end. */
    for (let i = 0; i < all.length; i += 6) Object.assign(out, await page.run(cut, all.slice(i, i + 6)));
    return Object.fromEntries(all.map(c => [c.id, { mark: mark(c.html), ...out[c.id] }]));
  } finally { await Promise.all([chrome.close(), site.close()]); }
}
export const written = layout => `{\n${Object.entries(layout).map(([id, l]) => `${JSON.stringify(id)}:${JSON.stringify(l)}`).join(',\n')}\n}\n`;
