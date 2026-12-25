/* The files of the book, for the tool, the tests and the build. Only Node.
     load(names?) → { chapters, asked, planned, plan, common, skills, exams }     chapters: all that lie in src/courses/k25/book, each with its `path`. asked: those that were named
                    (a number, a name, or the path of a file that may lie anywhere), or all. planned: id → title of every line of contents.txt. plan: the same lines as
                    [{ number, id, part, title }…], for what is not written yet
     check(chapter, book) → as checkChapter() of src/book/check.js, and whether a word lies on something in a drawn automaton (overlaps.mjs)
     langsOf(chapter path) → what a chapter keeps in code beside it: NN-id.langs.js, { name: { alphabet, has, … } } */
import { existsSync } from 'node:fs';
import { readdir, readFile } from 'node:fs/promises';
import { basename, join, relative, resolve } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { checkChapter } from '../../src/book/check.js';
import { parse } from '../../src/book/parse.js';
import { EXAMS } from '../../src/courses/k25/skills/exams.js';
import { skill } from '../../src/courses/k25/skills/index.js';
import { LANGUAGES } from '../../src/theory/languages.js';
import { overlaps } from './overlaps.mjs';

export const ROOT = resolve(fileURLToPath(import.meta.url), '../../..'), HOME = join(ROOT, 'src/courses/k25/book');
const FILE = /^\d+-[a-z0-9-]+\.md$/;

export async function chapterOf(path) {
  const c = parse(await readFile(path, 'utf8'), path);
  return Object.assign(c, { path: relative(process.cwd(), path) || path, full: path, langs: await langsOf(path) });
}
export async function langsOf(path) { const file = path.replace(/\.md$/, '.langs.js'); return existsSync(file) ? (await import(pathToFileURL(file))).default ?? {} : {}; }

export async function load(names = []) {
  const files = existsSync(HOME) ? (await readdir(HOME)).filter(f => FILE.test(f)).sort() : [], chapters = await Promise.all(files.map(f => chapterOf(join(HOME, f))));
  const common = existsSync(join(HOME, 'langs.js')) ? (await import(pathToFileURL(join(HOME, 'langs.js')))).LANGS ?? {} : {}, planned = new Map(), plan = [];
  if (existsSync(join(HOME, 'contents.txt'))) for (const l of (await readFile(join(HOME, 'contents.txt'), 'utf8')).split('\n')) { const m = /^\s*(\d+)-([a-z0-9-]+)\s*\|\s*(.*)$/.exec(l); if (!m) continue; const p = m[3].split('|').map(t => t.trim()); planned.set(m[2], p.at(-1)); plan.push({ number: +m[1], id: m[2], part: p[0], title: p.at(-1) }); }
  const asked = [];
  for (const n of names) {
    const c = chapters.find(c => c.id === n || String(c.number) === String(+n) && /^\d+$/.test(n) || `${String(c.number).padStart(2, '0')}-${c.id}` === basename(n, '.md') && !existsSync(resolve(n)) || c.full === resolve(n));
    if (c) asked.push(c); else if (existsSync(resolve(n))) { const own = await chapterOf(resolve(n)), i = chapters.findIndex(c => c.id === own.id); if (i >= 0) chapters[i] = own; else chapters.push(own); asked.push(own); } else throw new Error(`Δεν υπάρχει κεφάλαιο «${n}». Υπάρχουν: ${chapters.map(c => c.id).join(', ') || 'κανένα'}`);
  }
  chapters.sort((a, b) => a.number - b.number);
  return { chapters, asked: names.length ? asked : chapters, planned, plan, common, skills: id => !!skill(id), exams: Object.keys(EXAMS) };
}
/** The languages that have a name, for one chapter: its own, those of the book, those of src/theory. */
export const namedFor = (chapter, book) => name => chapter.langs?.[name] ?? book.common?.[name] ?? (Object.hasOwn(LANGUAGES, name) ? LANGUAGES[name] : undefined);
export const check = (chapter, book) => { const all = { ...book, named: namedFor(chapter, book) }; return [...checkChapter(chapter, all), ...overlaps(chapter, all)].sort((a, b) => a.line - b.line || a.note - b.note); };
