/* The book in the site: the text files of src/courses/k25/book become HTML while the site is built, so a phone never has to read or draw them itself.
     virtual:book         CHAPTERS: the list for the contents, small. PLAN: what contents.txt promises and nobody has written yet          virtual:book-words   WORDS: { terms, signs }, the glossary
     …/book/NN-id.md      a module with one chapter as render() gives it
   Every chapter has an address of its own that can be sent to a friend, dist/vivlio/<id>/index.html, with its text already in it: it can be read before any script has come, and
   without. A chapter that is only planned has an address too, which leads to its line in the contents. The sample, 00-dokimi, is there only while we work.
   While we work (npm run dev) those addresses are answered by vivlio/index.html, and a page reloads when a text file of the book is saved. A chapter with mistakes is
   shown as well as it can be: node tools/book.mjs check says what is wrong. */
import { mkdir, readFile, writeFile } from 'node:fs/promises';
import { join, sep } from 'node:path';
import { glossary, render, signsOf, titleOf } from '../../src/book/render.js';
import { chapterOf, contents, lexicon, PARTS, sheet, thumb } from '../../src/book/shell.js';
import { field, walk } from '../../src/book/parse.js';
import { safe } from '../../src/ui/maths.js';
import { HOME, load, namedFor } from './files.mjs';

const FILE = /[\\/]src[\\/]courses[\\/]k25[\\/]book[\\/]\d+-([a-z0-9-]+)\.md$/, NAME = 'Το βιβλίο της Κ25 · Θεωρία Υπολογισμού';
/** Where a link inside a chapter goes: beside it, from its own address. */
const href = own => (id, at) => id === own ? `#${at ?? ''}` : `../${id ? `${id}/` : ''}${at ? `#${at}` : ''}`;
const code = v => ({ code: `export default JSON.parse(${JSON.stringify(JSON.stringify(v))});`, moduleType: 'js', map: null });

export function book() {
  let store = null, mode = 'serve', out = 'dist';
  const all = () => store ??= load().then(b => {
    if (mode === 'build') b.chapters = b.chapters.filter(c => c.number > 0);
    const later = b.plan.filter(p => !b.chapters.some(c => c.id === p.id)), made = new Map(), one = c => { if (!made.has(c.id)) made.set(c.id, render(c, { chapters: b.chapters, plan: later, named: namedFor(c, b), href: href(c.id) })); return made.get(c.id); };
    const list = () => b.chapters.map(c => {
      const { html, pieces, skills, ...r } = one(c), lived = new Set(); walk(c.nodes, n => { if (n.name === 'game') for (const s of `${n.what ?? ''} ${n.title}`.split(/[\s,]+/).filter(Boolean)) lived.add(s); });
      return { ...r, about: field(c.head, 'about')?.value ?? '', problems: r.problems.map(({ skills, ...p }) => p), lived: [...lived].join(' ') };
    });
    return { ...b, later, one, list, words: () => ({ terms: glossary(b.chapters), signs: signsOf(b.chapters) }) };
  });
  return {
    name: 'book', enforce: 'pre',
    configResolved(c) { mode = c.command; out = c.build.outDir; if (!/^([\\/]|[A-Z]:)/i.test(out)) out = join(c.root, out); },
    resolveId: id => id === 'virtual:book' || id === 'virtual:book-words' ? '\0' + id : null,
    async load(id) {
      if (id === '\0virtual:book') return { ...code(null), code: `export const CHAPTERS = JSON.parse(${JSON.stringify(JSON.stringify((await all()).list()))}), PLAN = JSON.parse(${JSON.stringify(JSON.stringify((await all()).later))});` };
      if (id === '\0virtual:book-words') return { ...code(null), code: `export const WORDS = JSON.parse(${JSON.stringify(JSON.stringify((await all()).words()))});` };
      const name = FILE.exec(id.split('?')[0])?.[1];
      if (!name) return null;
      const b = await all(), c = b.chapters.find(c => c.id === name);
      return code(c ? b.one(c) : null);
    },
    configureServer(server) {
      server.watcher.on('all', (_, file) => { if (!file.startsWith(HOME + sep)) return; store = null; server.moduleGraph.invalidateAll(); server.ws.send({ type: 'full-reload' }); });
      server.middlewares.use((req, res, next) => { const m = /^\/vivlio\/[a-z0-9-]+\/?(?=$|\?)/.exec(req.url ?? ''); if (m) req.url = '/vivlio/index.html' + req.url.slice(m[0].length); next(); });
    },
    /** The pages of the chapters: the built vivlio/index.html with the text in it. What the frame asks for is one step further up. The links of the text know where they are (up: '../'). */
    async closeBundle() {
      if (mode !== 'build') return;
      const file = join(out, 'vivlio/index.html'), plain = await readFile(file, 'utf8').catch(() => null);
      if (!plain) return;
      const b = await all(), chapters = b.list(), words = b.words();
      const page = (main, title, about, deep) => (deep ? plain.replace(/(["'(])\.\.\//g, '$1../../') : plain).replace(/<!--book-->[\s\S]*<!--\/book-->/, () => main).replace(/<title>[^<]*<\/title>/, () => `<title>${safe(title)}</title>`).replace(/(<meta name="description" content=")[^"]*/, (_, a) => a + safe(about));
      const put = async (id, text) => { await mkdir(join(out, 'vivlio', id), { recursive: true }); await writeFile(join(out, 'vivlio', id, 'index.html'), text); };
      await writeFile(file, page(sheet({ main: contents(chapters, { plan: b.later }) }), NAME, 'Ολόκληρο το μάθημα της Θεωρίας Υπολογισμού, από το μηδέν ως την εξέταση, με προβλήματα και λύσεις.', false));
      for (const [i, c] of chapters.entries()) await put(c.id, page(sheet({ up: '../', part: c.part, chapter: `${c.number} · ${c.short}`, main: chapterOf(b.one(b.chapters[i]), chapters[i - 1], chapters[i + 1]), thumb: thumb(chapters[i - 1], chapters[i + 1]) }), `${c.title} · Το βιβλίο της Κ25`, (field(b.chapters[i].head, 'after')?.nodes?.find(n => n.items)?.items ?? []).map(x => x.text).join('. '), true));
      for (const p of b.later) await put(p.id, `<!DOCTYPE html>\n<html lang="el"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><meta name="robots" content="noindex"><meta http-equiv="refresh" content="0;url=../#${p.id}"><title>${safe(p.title)} · Το βιβλίο της Κ25</title></head><body><p>Αυτό το κεφάλαιο γράφεται. <a href="../#${p.id}">Τα περιεχόμενα</a></p></body></html>\n`);
      await put('lexiko', page(sheet({ up: '../', chapter: 'Λεξικό', main: lexicon(words, chapters) }), 'Λεξικό · Το βιβλίο της Κ25', 'Κάθε όρος και κάθε σημάδι του μαθήματος, στα ελληνικά και στα αγγλικά.', true));
      await put('ola', page(sheet({ up: '../', chapter: 'Όλο το βιβλίο', main: '<main class="contents"><p class="wait">Το βιβλίο μαζεύεται…</p></main>' }), NAME, 'Όλο το βιβλίο σε μία σελίδα, για εκτύπωση.', true));
    }
  };
}
export { PARTS, titleOf };
