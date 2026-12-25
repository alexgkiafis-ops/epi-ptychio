/* One chapter as one file that needs nothing else: for whoever writes it, and for paper. No script. With the style sheet of the book, if it is there.
     plainPage(chapter, book) → HTML */
import { existsSync } from 'node:fs';
import { readFile } from 'node:fs/promises';
import { join } from 'node:path';
import { render, titleOf } from '../../src/book/render.js';
import { safe } from '../../src/ui/maths.js';
import { namedFor, ROOT } from './files.mjs';

/* BOOK_LOOK=…/book.css: another style sheet, for whoever is making it. */
const LOOK = process.env.BOOK_LOOK ?? join(ROOT, 'src/book/book.css');

export async function plainPage(c, book) {
  const r = render(c, { chapters: book.chapters, named: namedFor(c, book), solutions: true }), css = [];
  for (const f of [LOOK, join(ROOT, 'src/book/basic.css')]) if (existsSync(f)) css.push((await readFile(f, 'utf8')).replace(/@import[^;]+;/g, ''));
  const font = async (name, file, range) => `@font-face{font-family:${name};font-weight:100 900;src:url(data:font/woff2;base64,${(await readFile(join(ROOT, 'public/fonts', file))).toString('base64')}) format('woff2');unicode-range:${range}}`;
  const fonts = [await font('Commissioner', 'commissioner-greek.woff2', 'U+0370-03FF'), await font('Commissioner', 'commissioner-latin.woff2', 'U+0000-00FF,U+0131,U+2000-206F,U+20AC,U+2190-21FF,U+2200-22FF,U+FEFF,U+FFFD')];
  return `<!DOCTYPE html>\n<html lang="el"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><title>${safe(titleOf(c))}</title><style>${fonts.join('\n')}\n${css.join('\n')}</style></head><body style="margin:0"><div class="vivlio">${r.html}</div></body></html>\n`;
}
