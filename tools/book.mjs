/* The book from the command line (docs/book-format.md).
     node tools/book.mjs check [chapter…]     everything that is wrong, with file, line and what would be right. Without a name: the whole book. Ends with 1 if something is
     node tools/book.mjs html <chapter> [file]     one plain page to look at, in the browser or on paper. Without a file: it says where it has put it
     node tools/book.mjs list                 the chapters that are there, and how much is in each
     node tools/book.mjs leaves               counts the pages again, after a chapter was changed (tools/book/leaves.mjs). It opens a browser: tools/turn.sh tools/cap.sh 2G in front
   A chapter is its number, its name, or the path of its file: 5, dfa-design, src/courses/k25/book/05-dfa-design.md, /tmp/draft/05-dfa-design.md
     --quiet   only what is wrong, without the notes
   Many run at once: put «timeout 120 tools/cap.sh 2G» in front. */
import { mkdir, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { check, load } from './book/files.mjs';

const args = process.argv.slice(2), quiet = args.includes('--quiet'), [what, ...names] = args.filter(a => !a.startsWith('--'));
if (!['check', 'html', 'list', 'leaves'].includes(what) || what === 'html' && !names.length) { console.log('node tools/book.mjs check [κεφάλαιο…] | html <κεφάλαιο> [αρχείο] | list | leaves'); process.exit(1); }
if (what === 'leaves') {
  const { FILE, measure, texts, written } = await import('./book/leaves.mjs'), { bind } = await import('../src/book/leaves.js'), all = await texts(), layout = await measure(all);
  await writeFile(FILE, written(layout)); console.log(`${bind(all, layout).total} σελίδες, ${all.length} κεφάλαια: ${FILE}`); process.exit(0);
}
const book = await load(what === 'html' ? names.slice(0, 1) : names);

if (what === 'list') for (const c of book.chapters) { const n = k => { let i = 0; for (const x of c.nodes) if (x.name === k) i++; return i; }; console.log(`${String(c.number).padStart(2, '0')} ${c.id.padEnd(22)} ${(c.head?.fields.find(f => f.key === 'title')?.value ?? '').padEnd(44)} δοκίμασε ${n('try')}, προβλήματα ${n('problem')}`); }
if (what === 'check') {
  let bad = 0, notes = 0;
  for (const c of book.asked) {
    const all = check(c, book);
    for (const x of all) { if (x.note) { notes++; if (quiet) continue; } else bad++; console.log(`${c.path}:${x.line}  ${x.note ? 'σημείωση: ' : ''}${x.what}${x.fix ? `\n    → ${x.fix.replace(/\n/g, '\n      ')}` : ''}`); }
  }
  console.log(bad ? `\n${bad} ${bad === 1 ? 'πράγμα θέλει' : 'πράγματα θέλουν'} διόρθωση${notes ? `, ${notes} σημειώσεις` : ''}.` : `Όλα στέκουν: ${book.asked.length} ${book.asked.length === 1 ? 'κεφάλαιο' : 'κεφάλαια'}${notes ? `, ${notes} σημειώσεις` : ''}.`);
  process.exitCode = bad ? 1 : 0;
}
if (what === 'html') {
  const { plainPage } = await import('./book/plain.mjs'), c = book.asked[0], file = names[1] ?? join(tmpdir(), 'k25-book', `${c.id}.html`);
  await mkdir(join(file, '..'), { recursive: true }); await writeFile(file, await plainPage(c, book)); console.log(file);
}
