/* The book in the site: the text files of src/courses/k25/book become HTML while the site is built, so a phone never has to read or draw them itself.
     virtual:book         CHAPTERS: the list for the contents, small. PLAN: what contents.txt promises and nobody has written yet          virtual:book-words   WORDS: { terms, signs }, the glossary
     …/book/NN-id.md      a module with one chapter as render() gives it
   The book is opened inside the game and nowhere else (user, 25/12/2026). While we work (npm run dev) it also has addresses of its own, /vivlio/ and /vivlio/<id>/, answered by
   vivlio/index.html, and a page reloads when a text file of the book is saved. A chapter with mistakes is shown as well as it can be: node tools/book.mjs check says what is wrong.
   The sample, 00-dokimi, is there only while we work. In the site those addresses, which were public for a morning, lead to the start of the game. */
import { mkdir, writeFile } from 'node:fs/promises';
import { join, sep } from 'node:path';
import { glossary, render, signsOf } from '../../src/book/render.js';
import { field, walk } from '../../src/book/parse.js';
import { HOME, load, namedFor } from './files.mjs';

const FILE = /[\\/]src[\\/]courses[\\/]k25[\\/]book[\\/]\d+-([a-z0-9-]+)\.md$/;
/** Where a link inside a chapter goes: beside it, from its own address. */
const href = own => (id, at) => id === own ? `#${at ?? ''}` : `../${id ? `${id}/` : ''}${at ? `#${at}` : ''}`;
/** A page that leads to the game, from an address the book had. home: the way there from it. */
export const onward = home => `<!DOCTYPE html>
<html lang="el"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><meta name="robots" content="noindex"><meta http-equiv="refresh" content="0;url=${home}"><title>Επί Πτυχίω</title></head>
<body style="background:#1c1208;color:#fff2cf;font:1.2rem/1.5 system-ui,sans-serif;padding:2rem"><p>Το βιβλίο το έχει η γιαγιά, μέσα στο παιχνίδι. <a href="${home}" style="color:#ffc42b">Πάμε</a></p></body></html>
`;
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
    /** The old addresses: each of them sends one on to the game. */
    async closeBundle() {
      if (mode !== 'build') return;
      const b = await all(), put = async (id, home) => { await mkdir(join(out, 'vivlio', id), { recursive: true }); await writeFile(join(out, 'vivlio', id, 'index.html'), onward(home)); };
      await put('', '../'); for (const id of [...b.chapters.map(c => c.id), 'lexiko', 'ola']) await put(id, '../../');
    }
  };
}
